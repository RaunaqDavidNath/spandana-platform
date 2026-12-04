#!/usr/bin/env python3
r"""TMD vs no-TMD model with full visualisation.

Train (uses the paths set below):   python tmd_model.py
Train with other paths:             python tmd_model.py --data FOLDER --labels labels.csv --out results
Predict one recording:              python tmd_model.py --predict recording.csv --meta AGE SEX BRUXISM
                                    e.g. --meta 30 F 1     (research use only)

DATA may be a folder (searched including sub-folders) or one CSV. Files may hold one subject each
or many subjects combined; rows are grouped by the "subject" column.
"""
import argparse, glob, os, re, warnings
import numpy as np, pandas as pd, joblib, matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap
from sklearn.base import clone
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.feature_selection import SelectKBest, f_classif, VarianceThreshold
from sklearn.decomposition import PCA
from sklearn.linear_model import LogisticRegression
from sklearn.svm import SVC
from sklearn.ensemble import RandomForestClassifier, ExtraTreesClassifier
from sklearn.inspection import permutation_importance
from sklearn.model_selection import StratifiedKFold
from sklearn.metrics import (roc_auc_score, roc_curve, precision_recall_curve, average_precision_score,
    balanced_accuracy_score, accuracy_score, recall_score, confusion_matrix, brier_score_loss)
warnings.filterwarnings('ignore')

# ---------------- your paths (change if you move the data) ----------------
DATA_PATH = r'D:\Desktop\capstonr\final dataset'
OUT_PATH = r'D:\Desktop\capstonr\results'
LABELS_PATH = None      # None = look for labels.csv in the data folder, its parent, or next to this script
# --------------------------------------------------------------------------

EMG = ['emg1_raw', 'emg2_raw']
AXES = ['ax_g', 'ay_g', 'az_g', 'gx_dps', 'gy_dps', 'gz_dps']
BLUE, ORANGE, AQUA, VIOLET = '#2a78d6', '#eb6834', '#1baf7a', '#4a3aa7'
INK, MUTED, GRID, BG = '#0b0b0b', '#52514e', '#e4e3df', '#fcfcfb'
SEQ = LinearSegmentedColormap.from_list('seq', ['#eef5fd', '#1c5cab'])
DIV = LinearSegmentedColormap.from_list('div', [BLUE, '#f0efec', ORANGE])
ACTS = ['rest', 'max_clench', 'max_opening', 'slow_open_close', 'jaw_left', 'jaw_right', 'chewing', 'speech', 'light_clench', 'rest_again']

def load(data_path):
    '''Return {subject: recording} from a folder or a single CSV (per-subject or combined).'''
    if os.path.isfile(data_path):
        paths = [data_path]
    elif os.path.isdir(data_path):
        paths = sorted(glob.glob(os.path.join(glob.escape(data_path), '**', '*.csv'), recursive=True))
    else:
        raise SystemExit(f'Data path not found: {data_path}')
    need = ['subject', 'step', 'activity', 'timestamp_ms'] + EMG + [f'imu{i}_{k}' for i in (1, 2) for k in AXES]
    recs, source = {}, {}
    for p in paths:
        head = pd.read_csv(p, nrows=0).columns
        if not set(need) <= set(head):
            continue                              # labels.csv, result tables, other files
        d = pd.read_csv(p, low_memory=False)
        d = d[d.subject.astype(str).str.fullmatch(r'sub_\d+')]      # drops pilot/test recordings
        for sid, g in d.groupby('subject', sort=False):
            if sid in recs:
                raise SystemExit(f'{sid} is in two files:\n  {source[sid]}\n  {p}\n'
                                 'Keep either the separate files or the combined file, not both.')
            recs[sid], source[sid] = g.reset_index(drop=True), p
    if not recs:
        raise SystemExit(f'No recordings with the expected columns found in: {data_path}')
    print(f'Loaded {len(recs)} subjects from {len(set(source.values()))} file(s)')
    return recs

def find_labels(data_path):
    here = os.path.dirname(os.path.abspath(__file__))
    folder = data_path if os.path.isdir(data_path) else os.path.dirname(os.path.abspath(data_path))
    for d in (folder, os.path.dirname(os.path.normpath(folder)), here):
        p = os.path.join(d, 'labels.csv')
        if os.path.isfile(p):
            return p
    raise SystemExit('labels.csv not found. Put it in the data folder, or run with --labels "full\\path\\labels.csv"')

# ---------------------------------------------------------------- features
def smooth(x, n=10):
    return x.rolling(n, min_periods=1, center=True).mean()

def rhythm(sig, fs=100.0):
    """Dominant 0.3-4 Hz frequency and the share of power near it."""
    x = np.asarray(sig, float) - np.mean(sig)
    p = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2
    f = np.fft.rfftfreq(len(x), 1 / fs)
    band = (f >= .3) & (f <= 4)
    k = f[band][p[band].argmax()]
    return k, p[band & (abs(f - k) <= .25)].sum() / (p[band].sum() + 1e-12)

def features(d):
    base = d[d.activity == 'rest'][EMG].median()
    e = (d[EMG] - base).clip(lower=0)
    mvc = e[d.activity == 'max_clench'].quantile(.95).clip(lower=1)
    n = e / mvc
    f = {}
    for act, g in d.groupby('activity', sort=False):
        if act == 'none':
            continue
        x, r = n.loc[g.index], e.loc[g.index].mean()
        if act != 'max_clench':
            f[f'{act}|emg_mean'] = x.values.mean()
            f[f'{act}|emg_p95'] = x.quantile(.95).mean()
        s = smooth(x)
        f[f'{act}|emg_cv'] = (s.std() / (s.mean() + .005)).mean()
        f[f'{act}|emg_asym'] = (r.iloc[0] - r.iloc[1]) / (r.sum() + 10)
        f[f'{act}|emg_absasym'] = abs(f[f'{act}|emg_asym'])
        f[f'{act}|emg_lrcorr'] = np.nan_to_num(s.iloc[:, 0].corr(s.iloc[:, 1]))
        for i in (1, 2):
            acc = smooth(g[[f'imu{i}_{k}' for k in AXES[:3]]])
            gyr = smooth(g[[f'imu{i}_{k}' for k in AXES[3:]]], 5)
            f[f'{act}|imu{i}_range'] = np.linalg.norm(acc.quantile(.95) - acc.quantile(.05))
            f[f'{act}|imu{i}_gyr_rms'] = np.sqrt((gyr ** 2).sum(axis=1).mean())
            f[f'{act}|imu{i}_gyr_p95'] = np.linalg.norm(gyr.abs().quantile(.95))
            f[f'{act}|imu{i}_jerk'] = np.sqrt((gyr.diff() ** 2).sum(axis=1).mean())
        if act in ('chewing', 'slow_open_close', 'speech'):
            ax = smooth(g.imu1_ax_g)
            f[f'{act}|rhythm_hz'], f[f'{act}|rhythm_regularity'] = rhythm(ax)
    return f

# ---------------------------------------------------------------- models
SELECTED = 'Extra trees'   # highest AUC in the earlier nested comparison on train+val

def models():
    pre = lambda *m: make_pipeline(VarianceThreshold(), StandardScaler(), *m)
    return {
        'Extra trees': pre(ExtraTreesClassifier(300, min_samples_leaf=3, class_weight='balanced', random_state=0, n_jobs=1)),
        'Random forest': pre(RandomForestClassifier(300, min_samples_leaf=3, class_weight='balanced', random_state=0, n_jobs=1)),
        'SVM (RBF)': pre(SelectKBest(f_classif, k=25), SVC(C=1, class_weight='balanced', probability=True, random_state=0)),
        'Logistic regression': pre(SelectKBest(f_classif, k=25), LogisticRegression(C=.1, class_weight='balanced', max_iter=5000)),
    }

def repeated_cv(m, X, y, repeats):
    P = np.zeros((repeats, len(y)))
    for r in range(repeats):
        for a, b in StratifiedKFold(5, shuffle=True, random_state=r).split(X, y):
            P[r, b] = clone(m).fit(X.iloc[a], y[a]).predict_proba(X.iloc[b])[:, 1]
    return P

def pick_threshold(y, p):
    fpr, tpr, th = roc_curve(y, p)
    return float(th[1:][np.argmax((tpr - fpr)[1:])])

def metrics(y, p, t):
    q = (p >= t).astype(int)
    return dict(auc=roc_auc_score(y, p), accuracy=accuracy_score(y, q), balanced_acc=balanced_accuracy_score(y, q),
                sensitivity=recall_score(y, q), specificity=recall_score(y, q, pos_label=0))

# ---------------------------------------------------------------- plotting helpers
NOTE = 'Research use only. Provisional: data provenance not confirmed.'

def style():
    plt.rcParams.update({'figure.facecolor': BG, 'axes.facecolor': BG, 'savefig.facecolor': BG, 'text.color': INK,
        'axes.labelcolor': MUTED, 'xtick.color': MUTED, 'ytick.color': MUTED, 'axes.edgecolor': GRID, 'axes.grid': True,
        'grid.color': GRID, 'grid.linewidth': .7, 'axes.axisbelow': True, 'axes.spines.top': False, 'axes.spines.right': False,
        'font.size': 10, 'axes.titlesize': 11, 'axes.titleweight': 'bold', 'legend.frameon': False})

def save(fig, out, name, extra=''):
    h = fig.get_size_inches()[1]
    fig.tight_layout(rect=[0, .3 / h, 1, 1])
    fig.text(.01, .08 / h, NOTE + ('  ' + extra if extra else ''), fontsize=8, color=MUTED)
    fig.savefig(os.path.join(out, name + '.png'), dpi=150); plt.close(fig); print('  plot', name, flush=True)

def strip(ax, values, y, rng):
    for k, col in ((0, BLUE), (1, ORANGE)):
        v = values[y == k]
        ax.scatter(k + rng.uniform(-.16, .16, len(v)), v, s=18, color=col, alpha=.75, edgecolor=BG, lw=.4)
        ax.hlines(np.median(v), k - .28, k + .28, color=INK, lw=2)
    ax.set_xticks([0, 1], ['No TMD', 'TMD']); ax.set_xlim(-.5, 1.5); ax.grid(axis='x', visible=False)

def annotate(ax, M, fmt, cmap, lo, hi, dark):
    ax.imshow(M, cmap=cmap, vmin=lo, vmax=hi, aspect='auto'); ax.grid(False)
    for i in range(M.shape[0]):
        for j in range(M.shape[1]):
            ax.text(j, i, fmt.format(M[i, j]), ha='center', va='center', fontsize=8, color='white' if dark(M[i, j]) else INK)

# ---------------------------------------------------------------- data plots
def plot_dataset(L, out):
    fig, ax = plt.subplots(2, 3, figsize=(13, 7.5))
    sev = L.severity.value_counts().reindex(['none', 'mild', 'moderate', 'severe'])
    ax[0, 0].bar(sev.index, sev.values, color=[BLUE] + [ORANGE] * 3, width=.65); ax[0, 0].bar_label(ax[0, 0].containers[0]); ax[0, 0].set_title('Severity')
    for a, col, title in ((ax[0, 1], 'recording_site', 'Clinic'), (ax[0, 2], 'sex', 'Sex'), (ax[1, 0], 'split', 'Split'), (ax[1, 1], 'bruxism', 'Bruxism (0 = no, 1 = yes)')):
        c = pd.crosstab(L[col], L.tmd_label); x = np.arange(len(c))
        for k, col_, lab in ((0, BLUE, 'No TMD'), (1, ORANGE, 'TMD')):
            b = a.bar(x + (k - .5) * .4, c[k], .37, color=col_, label=lab); a.bar_label(b, fontsize=8)
        a.set_xticks(x, [str(i).replace('clinic_', '') for i in c.index]); a.set_title(title); a.legend(fontsize=8); a.margins(y=.18)
    strip(ax[1, 2], L.age.values.astype(float), L.tmd_label.values, np.random.default_rng(0)); ax[1, 2].set_title('Age (years)')
    for a in ax.flat[:5]: a.grid(axis='x', visible=False)
    save(fig, out, '01_dataset_overview')

def plot_signals(recs, L, out):
    ids = [L.index[L.tmd_label == k][len(L[L.tmd_label == k]) // 2] for k in (0, 1)]
    cols = [('emg1_raw', 'EMG 1'), ('emg2_raw', 'EMG 2'), ('imu1_ax_g', 'IMU1 ax (g)'), ('imu1_gy_dps', 'IMU1 gy (dps)'), ('imu2_ax_g', 'IMU2 ax (g)'), ('imu2_gy_dps', 'IMU2 gy (dps)')]
    fig, axes = plt.subplots(len(cols), 2, figsize=(14, 12), sharey='row')
    for j, sid in enumerate(ids):
        d = recs[sid]; t = (d.timestamp_ms - d.timestamp_ms.iloc[0]) / 1000
        for i, (c, lab) in enumerate(cols):
            a = axes[i, j]; a.plot(t, d[c], color=[BLUE, ORANGE][j], lw=.6)
            for _, g in d.groupby('step', sort=False):
                x0 = t.loc[g.index[0]]; a.axvline(x0, color=MUTED, lw=.5, alpha=.5)
                if i == 0: a.text(x0 + .5, .97, int(g.step.iloc[0]), transform=a.get_xaxis_transform(), va='top', fontsize=8)
            if j == 0: a.set_ylabel(lab)
        axes[0, j].set_title(f'{sid}: {"TMD" if j else "no TMD"} ({L.severity[sid]})'); axes[-1, j].set_xlabel('Time (s); top numbers = protocol step')
    save(fig, out, '02_example_signals', 'Two example subjects.')

def plot_activity(F, L, suffix, title, name, out):
    fig, axes = plt.subplots(2, 5, figsize=(15, 7)); rng = np.random.default_rng(0)
    for a, act in zip(axes.flat, ACTS):
        c = f'{act}|{suffix}'
        if c in F: strip(a, F[c].values, L.tmd_label.values, rng)
        else: a.text(.5, .5, 'reference activity\n(used to normalise)', ha='center', va='center', transform=a.transAxes, color=MUTED); a.set_xticks([]); a.set_yticks([])
        a.set_title(act)
    fig.suptitle(title + ' (each dot = one subject, line = median; y-scales differ)', fontweight='bold')
    save(fig, out, name)

def plot_envelopes(recs, L, out):
    """Group-average EMG (share of max clench) over normalised activity time."""
    G = {a: [[], []] for a in ACTS}; grid = np.linspace(0, 1, 200)
    for sid in L.index:
        d = recs[sid]; e = (d[EMG] - d[d.activity == 'rest'][EMG].median()).clip(lower=0)
        n = (e / e[d.activity == 'max_clench'].quantile(.95).clip(lower=1)).mean(axis=1)
        for a in ACTS:
            v = smooth(n[d.activity == a], 25).values
            G[a][L.tmd_label[sid]].append(np.interp(grid, np.linspace(0, 1, len(v)), v))
    fig, axes = plt.subplots(2, 5, figsize=(15, 6.5))
    for ax, a in zip(axes.flat, ACTS):
        for k, col, lab in ((0, BLUE, 'No TMD'), (1, ORANGE, 'TMD')):
            M = 100 * np.array(G[a][k]); ax.plot(grid * 100, np.median(M, 0), color=col, lw=2, label=lab)
            ax.fill_between(grid * 100, np.percentile(M, 25, 0), np.percentile(M, 75, 0), color=col, alpha=.15, lw=0)
        ax.set_title(a); ax.set_xlabel('% of activity'); ax.set_ylabel('EMG, % of max clench')
    axes[0, 0].legend()
    save(fig, out, '05_group_emg_envelopes', 'Line = group median, band = middle 50%. Timing is not aligned between subjects; y-scales differ.')

def plot_structure(F, L, out):
    y = L.tmd_label.values; dev = (L.split != 'test').values
    top = sorted(F.columns, key=lambda c: -abs(roc_auc_score(y[dev], F[c][dev]) - .5))[:15]
    C = F[top][dev].corr().fillna(0).values
    fig, ax = plt.subplots(figsize=(11, 9.5)); annotate(ax, C, '{:.1f}', DIV, -1, 1, lambda v: abs(v) > .75)
    lab = [c.replace('|', ': ') for c in top]; ax.set_yticks(range(15), lab); ax.set_xticks(range(15), lab, rotation=60, ha='right')
    ax.set_title('Correlation between the 15 most discriminative features (train + val)'); save(fig, out, '08_feature_correlation')
    sc = StandardScaler().fit(F[dev]); p = PCA(2, random_state=0).fit(sc.transform(F[dev])); Z = p.transform(sc.transform(F))
    fig, ax = plt.subplots(figsize=(8, 6))
    for k, col, lab_ in ((0, BLUE, 'No TMD'), (1, ORANGE, 'TMD')):
        for te, mk in ((False, 'o'), (True, '^')):
            s = (y == k) & (dev != te); ax.scatter(Z[s, 0], Z[s, 1], color=col, marker=mk, s=45, edgecolor=BG, label=f'{lab_}, {"test" if te else "train+val"}')
    ax.set_xlabel(f'PC1 ({100 * p.explained_variance_ratio_[0]:.0f}% of variance)'); ax.set_ylabel(f'PC2 ({100 * p.explained_variance_ratio_[1]:.0f}%)')
    ax.set_title('PCA of all signal features'); ax.legend(fontsize=8); save(fig, out, '09_pca', 'PCA fitted on train+val; ignores labels.')

# ---------------------------------------------------------------- model plots
def plot_models(cv, y, out):
    cols = dict(zip(cv, [BLUE, ORANGE, AQUA, VIOLET]))
    fig, ax = plt.subplots(1, 2, figsize=(12, 5.4))
    for n, P in cv.items():
        p = P.mean(0); fpr, tpr, _ = roc_curve(y, p); pr, rc, _ = precision_recall_curve(y, p)
        ax[0].plot(fpr, tpr, color=cols[n], lw=2, label=f'{n} ({roc_auc_score(y, p):.2f})')
        ax[1].plot(rc, pr, color=cols[n], lw=2, label=f'{n} ({average_precision_score(y, p):.2f})')
    ax[0].plot([0, 1], [0, 1], '--', color=MUTED, lw=1); ax[1].axhline(y.mean(), ls='--', color=MUTED, lw=1)
    ax[0].set(title='ROC (AUC in legend)', xlabel='False positive rate', ylabel='Sensitivity')
    ax[1].set(title='Precision-recall (average precision)', xlabel='Sensitivity (recall)', ylabel='Precision', ylim=(0, 1.03))
    for a in ax: a.legend(fontsize=8, loc='lower right' if a is ax[0] else 'lower left')
    save(fig, out, '10_roc_pr', 'Train+val; scores averaged over CV repeats (reads slightly higher than per-repeat means).')
    names = list(cv); keys = ['auc', 'accuracy', 'balanced_acc', 'sensitivity', 'specificity']
    M = np.array([[np.mean([metrics(y, p, .5)[k] for p in cv[n]]) for k in keys] for n in names])
    fig, ax = plt.subplots(figsize=(9, 3.8)); annotate(ax, M, '{:.2f}', SEQ, .4, 1, lambda v: v > .72)
    ax.set_xticks(range(5), ['AUC', 'Accuracy', 'Balanced acc.', 'Sensitivity', 'Specificity']); ax.set_yticks(range(len(names)), names)
    ax.set_title('Model comparison, repeated 5-fold CV (threshold 0.5)'); save(fig, out, '11_model_metrics')
    fig, ax = plt.subplots(figsize=(9, 4))
    for i, n in enumerate(names):
        v = [roc_auc_score(y, p) for p in cv[n]]; ax.scatter(v, np.full(len(v), i) + np.linspace(-.18, .18, len(v)), color=cols[n], s=30)
        ax.vlines(np.mean(v), i - .3, i + .3, color=INK, lw=2)
    ax.set_yticks(range(len(names)), names); ax.invert_yaxis(); ax.set_xlabel('AUC (one dot per CV repeat; line = mean)'); ax.set_title('Stability across random splits')
    save(fig, out, '12_cv_stability')
    return pd.DataFrame(M, index=names, columns=keys)

def plot_selected(p, y, t, pt, yt, Lt, out):
    fig, ax = plt.subplots(1, 2, figsize=(9.5, 4.4))
    for a, (title, yy, pp) in zip(ax, [('Cross-validation', y, p), (f'Test (n={len(yt)})', yt, pt)]):
        cm = confusion_matrix(yy, (pp >= t).astype(int)); annotate(a, cm / cm.sum(1, keepdims=True), '{:.0%}', SEQ, 0, 1, lambda v: v > .55)
        for i in range(2):
            for j in range(2): a.text(j, i + .22, f'n = {cm[i, j]}', ha='center', fontsize=9, color='white' if cm[i, j] / cm[i].sum() > .55 else INK)
        a.set_xticks([0, 1], ['No TMD', 'TMD']); a.set_yticks([0, 1], ['No TMD', 'TMD']); a.set(title=title, xlabel='Predicted', ylabel='Actual')
    save(fig, out, '13_confusion')
    fig, ax = plt.subplots(1, 2, figsize=(12, 4.6))
    th = np.linspace(.1, .9, 161)
    for k, col, lab in (('sensitivity', ORANGE, 'Sensitivity'), ('specificity', BLUE, 'Specificity'), ('balanced_acc', AQUA, 'Balanced accuracy')):
        ax[0].plot(th, [metrics(y, p, x)[k] for x in th], color=col, lw=2, label=lab)
    ax[0].axvline(t, color=INK, ls='--', lw=1); ax[0].set(title=f'Threshold trade-off (chosen {t:.2f})', xlabel='Decision threshold'); ax[0].legend(fontsize=8)
    for k, col, lab in ((0, BLUE, 'No TMD'), (1, ORANGE, 'TMD')):
        ax[1].hist(p[y == k], bins=np.linspace(0, 1, 21), color=col, alpha=.65, label=lab, edgecolor=BG)
    ax[1].axvline(t, color=INK, ls='--', lw=1); ax[1].set(title='Predicted scores', xlabel='TMD score', ylabel='Subjects'); ax[1].legend()
    save(fig, out, '14_threshold_scores', 'Threshold chosen on these same CV scores, so metrics at it are slightly optimistic.')
    bins = np.linspace(0, 1, 6); idx = np.clip(np.digitize(p, bins) - 1, 0, 4)
    fig, ax = plt.subplots(figsize=(6, 5.4)); ax.plot([0, 1], [0, 1], '--', color=MUTED, lw=1)
    pts = [(p[idx == i].mean(), y[idx == i].mean(), (idx == i).sum()) for i in range(5) if (idx == i).any()]
    ax.plot([a for a, _, _ in pts], [b for _, b, _ in pts], 'o-', color=BLUE, lw=2, ms=8)
    for a, b, n in pts: ax.annotate(f'n={n}', (a, b), textcoords='offset points', xytext=(6, -12), fontsize=8)
    ax.set(title=f'Calibration (Brier score {brier_score_loss(y, p):.3f})', xlabel='Mean predicted score', ylabel='Observed share with TMD', xlim=(0, 1), ylim=(-.03, 1.05))
    save(fig, out, '15_calibration')
    order = np.argsort(pt); fig, ax = plt.subplots(figsize=(10, 4.6))
    ax.bar(range(len(pt)), pt[order], color=[ORANGE if v else BLUE for v in yt[order]], width=.7); ax.axhline(t, color=INK, ls='--', lw=1)
    ax.set_xticks(range(len(pt)), [f'{Lt.index[i][-4:]}\n{Lt.severity.iloc[i]}' for i in order], fontsize=8); ax.set_ylabel('TMD score'); ax.grid(axis='x', visible=False)
    ax.set_title('Test subjects (orange = TMD, blue = no TMD; dashed = threshold)'); save(fig, out, '16_test_subjects')

def plot_subgroups(p, y, t, L, out):
    q = (p >= t).astype(int); fig, ax = plt.subplots(1, 2, figsize=(12, 4.6))
    for a, col, order, title in ((ax[0], 'severity', ['none', 'mild', 'moderate', 'severe'], 'Correct, by severity'), (ax[1], 'recording_site', sorted(L.recording_site.unique()), 'Correct, by clinic')):
        g = [(L[col] == k).values for k in order]; v = [(q[s] == y[s]).mean() if s.any() else 0 for s in g]
        b = a.bar([k.replace('clinic_', '') for k in order], v, color=BLUE, width=.65)
        a.bar_label(b, [f'{(q[s] == y[s]).sum()}/{s.sum()}' for s in g], fontsize=8); a.set(title=title, ylim=(0, 1.12), ylabel='Share correct'); a.grid(axis='x', visible=False)
    save(fig, out, '17_subgroups', 'Train+val CV predictions; clinics without such subjects are not shown; groups are small.')

def plot_learning(m, X, y, out):
    fr = [.35, .5, .65, .8, 1.0]; tr, te, n = [], [], []
    for f in fr:
        a_, b_ = [], []
        for r in range(4):
            for a, b in StratifiedKFold(5, shuffle=True, random_state=r).split(X, y):
                rng = np.random.default_rng(r)
                s = np.concatenate([rng.permutation(a[y[a] == k])[:int(round(f * (y[a] == k).sum()))] for k in (0, 1)])
                mm = clone(m).fit(X.iloc[s], y[s]); a_.append(roc_auc_score(y[s], mm.predict_proba(X.iloc[s])[:, 1])); b_.append(roc_auc_score(y[b], mm.predict_proba(X.iloc[b])[:, 1]))
        tr.append(np.mean(a_)); te.append(np.mean(b_)); n.append(len(s))
    fig, ax = plt.subplots(figsize=(8, 4.8)); ax.plot(n, tr, 'o-', color=ORANGE, lw=2, label='Training'); ax.plot(n, te, 'o-', color=BLUE, lw=2, label='Cross-validation')
    for x, v in zip(n, te): ax.annotate(f'{v:.2f}', (x, v), textcoords='offset points', xytext=(0, -15), ha='center', fontsize=8)
    ax.set(title='Learning curve', xlabel='Training subjects', ylabel='AUC', ylim=(.45, 1.04)); ax.legend(); save(fig, out, '18_learning_curve')

def plot_importance(m, X, y, out):
    acc = np.zeros(X.shape[1])
    for a, b in StratifiedKFold(5, shuffle=True, random_state=0).split(X, y):
        mm = clone(m).fit(X.iloc[a], y[a])
        acc += permutation_importance(mm, X.iloc[b], y[b], scoring='roc_auc', n_repeats=5, random_state=0).importances_mean / 5
    s = pd.Series(acc, X.columns).sort_values(ascending=False); s.to_csv(os.path.join(out, 'feature_importance.csv'))
    t = s.head(15)[::-1]; fig, ax = plt.subplots(figsize=(9.5, 6)); ax.barh([c.replace('|', ': ') for c in t.index], t.values, color=BLUE, height=.65)
    ax.set(title='Permutation importance on held-out folds', xlabel='Drop in AUC when the feature is shuffled'); ax.grid(axis='y', visible=False)
    save(fig, out, '19_feature_importance', 'Correlated features hide each other.')

# ---------------------------------------------------------------- run
def meta_row(age, sex, brux):
    return {'age': float(age), 'male': int(str(sex).upper() == 'M'), 'bruxism': int(brux)}

def predict(a):
    path = os.path.join(a.out, 'tmd_model.joblib')
    if not os.path.isfile(path): raise SystemExit('No trained model yet. Run training first: python tmd_model.py')
    b = joblib.load(path)
    if not a.meta: raise SystemExit('Add --meta AGE SEX BRUXISM')
    row = {**features(pd.read_csv(a.predict)), **meta_row(*a.meta)}
    x = pd.DataFrame([row]).reindex(columns=b['columns']).fillna(0)
    p = b['model'].predict_proba(x)[0, 1]
    print(f'TMD score {p:.3f} (threshold {b["threshold"]:.3f}) -> {"TMD" if p >= b["threshold"] else "no TMD"}   [research use only, not a diagnosis]')

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--data', default=DATA_PATH); ap.add_argument('--labels', default=LABELS_PATH); ap.add_argument('--out', default=OUT_PATH)
    ap.add_argument('--repeats', type=int, default=10); ap.add_argument('--predict'); ap.add_argument('--meta', nargs=3)
    a = ap.parse_args()
    if a.predict: return predict(a)
    a.labels = a.labels or find_labels(a.data)
    print(f'Data:    {a.data}\nLabels:  {a.labels}\nResults: {a.out}')
    os.makedirs(a.out, exist_ok=True); style()
    recs = load(a.data); L = pd.read_csv(a.labels).set_index('subject')
    gone = set(L.index) - set(recs)
    if gone: raise SystemExit(f'No recording for: {sorted(gone)}')
    F = pd.DataFrame({s: features(recs[s]) for s in L.index}).T.fillna(0)
    F.to_csv(os.path.join(a.out, 'features.csv'), index_label='subject')
    X = pd.concat([F, pd.DataFrame([meta_row(r.age, r.sex, r.bruxism) for r in L.itertuples()], index=L.index)], axis=1)
    y = L.tmd_label.values; dev = (L.split != 'test').values; Xd, yd = X[dev], y[dev]

    print('Data plots')
    plot_dataset(L, a.out); plot_signals(recs, L, a.out)
    plot_activity(F, L, 'emg_mean', 'Mean EMG, share of max clench', '03_emg_by_activity', a.out)
    plot_activity(F, L, 'imu1_range', 'IMU1 movement range (g)', '04_imu1_range_by_activity', a.out)
    plot_envelopes(recs, L, a.out)
    plot_activity(F, L, 'emg_absasym', 'EMG left/right imbalance', '06_emg_asymmetry', a.out)
    plot_activity(F, L, 'imu2_range', 'IMU2 movement range (g)', '07_imu2_range_by_activity', a.out)
    plot_structure(F, L, a.out)

    print('Training')
    cv = {n: repeated_cv(m, Xd, yd, a.repeats) for n, m in models().items()}
    plot_models(cv, yd, a.out).to_csv(os.path.join(a.out, 'model_comparison.csv'))
    p = cv[SELECTED].mean(0); t = pick_threshold(yd, p)
    final = clone(models()[SELECTED]).fit(Xd, yd); pt = final.predict_proba(X[~dev])[:, 1]; yt = y[~dev]
    plot_selected(p, yd, t, pt, yt, L[~dev], a.out); plot_subgroups(p, yd, t, L[dev], a.out)
    plot_learning(models()[SELECTED], Xd, yd, a.out); plot_importance(models()[SELECTED], Xd, yd, a.out)
    R = pd.DataFrame({'cross-validation (mean of repeats)': pd.DataFrame([metrics(yd, q, t) for q in cv[SELECTED]]).mean(), 'test': pd.Series(metrics(yt, pt, t))}).T
    R.to_csv(os.path.join(a.out, 'final_metrics.csv'))
    pd.DataFrame({'subject': L.index[~dev], 'true': yt, 'score': pt, 'predicted': (pt >= t).astype(int)}).to_csv(os.path.join(a.out, 'test_predictions.csv'), index=False)
    joblib.dump({'model': final, 'columns': list(X.columns), 'threshold': t}, os.path.join(a.out, 'tmd_model.joblib'))
    print(f'\nSaved plots, tables and model to: {a.out}')
    print('\n' + pd.read_csv(os.path.join(a.out, 'model_comparison.csv'), index_col=0).round(3).to_string())
    print(f'\n{SELECTED}, threshold {t:.3f}\n' + R.round(3).to_string() + f'\nTest correct: {((pt >= t) == yt).sum()}/{len(yt)}')

if __name__ == '__main__':
    main()
