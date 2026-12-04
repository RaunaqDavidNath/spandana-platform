r"""Predict TMD for your own recordings with the trained model.   0 = no TMD, 1 = TMD

    python predict.py "D:\path\my_recording.csv" --age 30 --sex F --bruxism 1
    python predict.py "D:\path\folder_of_csvs" --patients patients.csv
    python predict.py "D:\path\my_recording.csv"            (asks for age, sex, bruxism)

patients.csv columns: subject,age,sex,bruxism
Keep this file in the same folder as tmd_model.py. Research use only, not a diagnosis.
"""
import argparse, glob, os, re, sys
import numpy as np, pandas as pd, joblib
import tmd_model as T

NAMES = {1: 'rest', 2: 'max_clench', 3: 'max_opening', 4: 'slow_open_close', 5: 'jaw_left', 6: 'jaw_right',
         7: 'chewing', 8: 'speech', 9: 'light_clench', 10: 'rest_again'}
SENSORS = T.EMG + [f'imu{i}_{k}' for i in (1, 2) for k in T.AXES]

def read_recordings(path):
    if os.path.isfile(path):
        files = [path]
    elif os.path.isdir(path):
        files = sorted(glob.glob(os.path.join(glob.escape(path), '**', '*.csv'), recursive=True))
    else:
        sys.exit(f'Not found: {path}')
    for f in files:
        d = pd.read_csv(f, low_memory=False)
        if not set(SENSORS) <= set(d.columns):
            if os.path.isfile(path):
                sys.exit(f'Missing columns: {sorted(set(SENSORS) - set(d.columns))}')
            continue                                     # labels, patients or result tables
        if 'step' not in d or 'timestamp_ms' not in d:
            yield os.path.basename(f), f, None, 'no step or timestamp_ms column'; continue
        if 'activity' not in d:
            d['activity'] = d.step.map(NAMES).fillna('none')
        if 'subject' not in d:
            m = re.match(r'(?:emg_imu_)?(.+?)(?:_\d{8}_\d{6})?\.csv$', os.path.basename(f), re.I)
            d['subject'] = m[1] if m else os.path.basename(f)
        for sid, g in d.groupby('subject', sort=False):
            yield str(sid), f, g.reset_index(drop=True), None

def check(d):
    """Return (reason to refuse or None, warnings)."""
    count = d.activity.value_counts()
    short = [a for a in T.ACTS if count.get(a, 0) < 300]
    if short:
        return 'activities missing or shorter than 3 s: ' + ', '.join(short), []
    for c in SENSORS:
        if d[c].isna().mean() > .05:
            return f'more than 5% of {c} is empty', []
    if (d[T.EMG] < 0).any(axis=1).mean() > .05:
        return 'EMG sensor read errors (-1) in more than 5% of rows', []
    warn = []
    a = d[[f'imu1_{k}' for k in T.AXES]].values * [-1, 1, 1, 1, -1, -1]
    if np.isclose(a, d[[f'imu2_{k}' for k in T.AXES]].values, atol=1e-3).all(axis=1).mean() > .99:
        warn.append('IMU2 is a mirror copy of IMU1')
    mc = d[d.activity == 'max_clench']
    if (mc[T.EMG] >= 24100).mean().max() > .05:
        warn.append('EMG clipped in max clench')
    if (d[d.activity == 'rest'][T.EMG].std() == 0).any():
        warn.append('flat EMG at rest')
    return None, warn

def ask(sid):
    if not sys.stdin.isatty():
        sys.exit('Give --age --sex --bruxism, or --patients patients.csv')
    print(f'\nDetails for {sid}')
    while True:
        try:
            age = float(input('  Age: ')); sex = input('  Sex (M/F): ').strip().upper(); b = int(input('  Bruxism (0 = no, 1 = yes): '))
            if 0 < age < 120 and sex in ('M', 'F') and b in (0, 1):
                return age, sex, b
        except ValueError:
            pass
        print('  Please enter valid values.')

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('input', help='one CSV or a folder of CSVs')
    ap.add_argument('--model', default=os.path.join(T.OUT_PATH, 'tmd_model.joblib'))
    ap.add_argument('--patients'); ap.add_argument('--age', type=float); ap.add_argument('--sex', choices=['M', 'F', 'm', 'f'])
    ap.add_argument('--bruxism', type=int, choices=[0, 1]); ap.add_argument('--out', default='predictions.csv')
    a = ap.parse_args()
    if not os.path.isfile(a.model):
        sys.exit(f'Model not found: {a.model}\nTrain first (python tmd_model.py) or give --model "full\\path\\tmd_model.joblib"')
    bundle = joblib.load(a.model); t = bundle['threshold']
    people = None
    if a.patients:
        people = pd.read_csv(a.patients, dtype={'subject': str}).set_index('subject')
    recs = list(read_recordings(a.input))
    if not recs:
        sys.exit('No recording CSVs found.')
    given = [a.age, a.sex, a.bruxism]
    if any(v is not None for v in given) and (None in given or len(recs) > 1):
        sys.exit('--age, --sex and --bruxism must be given together, for a single recording. For several, use --patients.')
    rows = []
    for sid, f, d, err in recs:
        row = dict(subject=sid, file=os.path.basename(f), tmd_score=np.nan, prediction=pd.NA, result='NOT PREDICTED', notes=err or '')
        rows.append(row)
        if err: continue
        err, warn = check(d)
        if err: row['notes'] = err; continue
        if people is not None:
            if sid not in people.index: row['notes'] = 'not listed in patients file'; continue
            r = people.loc[sid]
            if r[['age', 'sex', 'bruxism']].isna().any() or str(r.sex).strip().upper() not in ('M', 'F') or r.bruxism not in (0, 1):
                row['notes'] = 'invalid age, sex or bruxism in patients file'; continue
            info = (r.age, str(r.sex).strip(), r.bruxism)
        else:
            info = tuple(given) if a.age is not None else ask(sid)
        x = pd.DataFrame([{**T.features(d), **T.meta_row(*info)}]).reindex(columns=bundle['columns']).fillna(0)
        p = float(bundle['model'].predict_proba(x)[0, 1]); y = int(p >= t)
        row.update(tmd_score=round(p, 3), prediction=y, result='TMD' if y else 'No TMD')
        if abs(p - t) < .05: warn.append('borderline score')
        row['notes'] = '; '.join(warn)
    R = pd.DataFrame(rows); R.to_csv(a.out, index=False)
    print(f'\nThreshold {t:.3f}: score at or above it = 1 (TMD), below = 0 (no TMD)\n')
    for r in rows:
        print(f"{r['subject']:<16} score {r['tmd_score']:.3f}  ->  {r['prediction'] if not pd.isna(r['prediction']) else '-'}  {r['result']}" + (f"   [{r['notes']}]" if r['notes'] else ''))
    print(f'\nSaved to {os.path.abspath(a.out)}\nResearch use only, not a diagnosis.')

if __name__ == '__main__':
    main()