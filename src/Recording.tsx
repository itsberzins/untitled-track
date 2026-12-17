import React, { useEffect, useRef, useState } from 'react';
import { uid, valid, planned, statistics, type State, type Rep, type Result, type Session } from './model.ts';
import { Field, Icon, Badge, Modal } from './ui.tsx';
import type { Save } from './Builder.tsx';
function Cell({ row, write, scope, disabled, label }: {
    row?: Result;
    write: (value: string) => Promise<boolean>;
    scope: string;
    disabled: boolean;
    label: string;
}) {
    const [pending, setDraft] = useState<string | null>(() => disabled ? null : sessionStorage.getItem(scope));
    const draft = pending ?? row?.value ?? '';
    const [msg, setMessage] = useState('');
    const dirty = pending !== null && !disabled;
    const latest = useRef(draft);
    latest.current = draft;
    const inFlight = useRef<string | null>(null);
    async function commit() {
        if (disabled || !dirty || inFlight.current === draft)
            return;
        if (!valid(draft)) {
            setMessage('Invalid time');
            return;
        }
        inFlight.current = draft;
        try {
            if (await write(draft)) {
                if (latest.current === draft) {
                    sessionStorage.removeItem(scope);
                    setDraft(null);
                    setMessage('Saved');
                }
            }
            else
                setMessage('Retry save');
        }
        finally {
            if (inFlight.current === draft)
                inFlight.current = null;
        }
    }
    useEffect(() => {
        if (!dirty || disabled)
            return;
        const t = setTimeout(() => void commit(), 850);
        return () => clearTimeout(t);
    }, [draft, dirty, disabled]);
    return <div className="cell">
    <input aria-label={label} placeholder="—" inputMode="decimal" readOnly={disabled} value={draft} onChange={e => {
            setDraft(e.target.value === (row?.value ?? '') && inFlight.current === null ? null : e.target.value);
            if (e.target.value === (row?.value ?? '') && inFlight.current === null)
                sessionStorage.removeItem(scope);
            else
                sessionStorage.setItem(scope, e.target.value);
            setMessage('Pending');
        }} onBlur={() => void commit()} onKeyDown={e => {
            if (e.key === 'Enter') {
                e.preventDefault();
                const cells = Array.from(document.querySelectorAll<HTMLInputElement>('.cell input')).filter(input => input.getClientRects().length);
                cells[cells.indexOf(e.currentTarget) + 1]?.focus();
            }
        }}/>
        {(dirty || msg === 'Invalid time') && <small>
        {valid(draft) ? msg || 'Pending' : 'Invalid time'}
        </small>}
    </div>;
}
export function Recording({ s, session, save, coach, copy, editPlan, scope }: {
    s: State;
    session: Session;
    save: Save;
    coach: boolean;
    copy: () => void;
    editPlan: () => void;
    scope: string;
}) {
    const ps = s.participants.filter(x => x.session_id === session.id);
    const bs = s.blocks.filter(x => x.session_id === session.id);
    const [active, setActive] = useState(ps[0]?.athlete_id ?? '');
    const [detail, setDetail] = useState<{
        a: string;
        r: Rep;
    } | null>(null);
    const [review, setReview] = useState(false);
    const [version, setVersion] = useState(0);
    const name = (id: string) => s.athletes.find(x => x.id === id)?.name ?? '';
    const get = (a: string, r: string) => s.results.find(x => x.athlete_id === a && x.rep_id === r);
    const edit = (a: string, r: Rep, patch: Partial<Result>) => save(data => {
        let row = data.results.find(x => x.rep_id === r.id && x.athlete_id === a);
        if (!row) {
            row = { id: uid(), athlete_id: a, session_id: session.id, rep_id: r.id, value: '', note: '', wind: '', method: 'Unspecified' };
            data.results.push(row);
        }
        Object.assign(row, patch);
        if (data.sessions.find(x => x.id === session.id)!.status === 'Planned')
            data.sessions.find(x => x.id === session.id)!.status = 'Ongoing';
    });
    const draftPrefix = scope + ':' + session.id + ':';
    const finish = async () => {
        if (Object.keys(sessionStorage).some(k => k.startsWith(draftPrefix))) {
            alert('Finish saving or correct pending result fields first.');
            return;
        }
        if (await save(data => {
            data.sessions.find(x => x.id === session.id)!.status = 'Completed';
        }))
            setReview(false);
    };
    return <><div className="row">
    <Badge status={session.status}/>
    <span className="muted">{session.day} · {session.start_time.slice(0, 5)} · {session.location}</span>
    </div>{session.objective && <p>
        {session.objective}
        </p>}
    <Field label="Athlete in focus">
    <select value={active} onChange={e => setActive(e.target.value)}>
        {ps.map(p => <option key={p.id} value={p.athlete_id}>
        {name(p.athlete_id)}
        </option>)}
    </select>
    </Field>
        {ps.filter(p => p.athlete_id === active).map(p => <div key={p.id} className="fields">
        <Field label="Attendance">
        <select disabled={!coach} value={p.attendance} onChange={e => {
                const value = e.target.value;
                void save(d => {
                    d.participants.find(x => x.id === p.id)!.attendance = value;
                });
            }}>
            {['Unmarked', 'Present', 'Absent', 'Late'].map(x => <option key={x}>
            {x}
            </option>)}
        </select>
        </Field>
        <Field label="Athlete feedback">
        <input readOnly={!coach} key={p.id} defaultValue={p.note} onBlur={e => {
                const note = e.target.value;
                if (note !== p.note)
                    void save(d => {
                        d.participants.find(x => x.id === p.id)!.note = note;
                    });
            }}/>
        </Field>
        </div>)}
        {bs.map(b => {
            const mod = s.modifications.find(x => x.block_id === b.id && x.athlete_id === active);
            const max = b.reps * b.sets;
            return <fieldset key={b.id}>
            <legend>
            {b.name}
            </legend>
            <p>{b.sets > 1 ? b.sets + ' sets · ' : ''}{b.reps} × {b.distance} m · {b.category}{b.recovery && ' · ' + b.recovery + ' recovery'}</p>
            <p className="muted">
            {[b.set_recovery && b.set_recovery + ' between sets', b.target && 'Target ' + b.target, b.intensity, b.weight && b.weight + ' kg', b.instructions].filter(Boolean).join(' · ')}
            </p>

                {coach && active && <details>
                <summary>Individual plan · {name(active)}</summary>
                <form key={active + ':' + (mod?.count ?? max)} onSubmit={async (e) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        const count = Number(f.get('count'));
                        const target = String(f.get('target'));
                        if (s.results.some(r => r.athlete_id === active && (r.value || r.note) && s.reps.some(rep => rep.id === r.rep_id && rep.block_id === b.id && rep.ordinal > count))) {
                            alert('A repetition beyond this limit already has a record.');
                            return;
                        }
                        await save(d => {
                            const existing = d.modifications.find(x => x.block_id === b.id && x.athlete_id === active);
                            if (existing)
                                Object.assign(existing, { count, target });
                            else
                                d.modifications.push({ id: uid(), block_id: b.id, athlete_id: active, session_id: session.id, count, target });
                            for (let i = 1; i <= count; i++)
                                if (!d.reps.some(r => r.block_id === b.id && r.ordinal === i))
                                    d.reps.push({ id: uid(), block_id: b.id, session_id: session.id, ordinal: i });
                        });
                    }}>
                <div className="fields">
                <Field label="Individual repetitions">
                <input name="count" type="number" min="0" max="2000" defaultValue={mod?.count ?? max} required/>
                </Field>
                <Field label="Individual target">
                <input name="target" defaultValue={mod?.target ?? b.target}/>
                </Field>
                </div>
                <button>Apply individual plan</button>
                </form>
                </details>}

            {!coach && mod && <p>Individual target · {mod.target || 'Unspecified'}</p>}

            <div className="result-grid">
                {ps.map(p => {
                    const reps = planned(s, b, p.athlete_id);
                    const stats = statistics(reps.map(r => ({ value: get(p.athlete_id, r.id)?.value ?? '', distance: b.distance })));
                    return <section className={p.athlete_id === active ? 'focus-athlete' : ''} key={p.id}>
                    <strong>
                    {name(p.athlete_id)}
                    </strong>
                    <div className="rep-list">
                        {reps.map(r => {
                            const key = draftPrefix + p.athlete_id + ':' + r.id;
                            return <div key={key}>
                            <small>REP {r.ordinal}</small>
                            <Cell key={key + version} scope={key} row={get(p.athlete_id, r.id)} disabled={!coach} label={name(p.athlete_id) + ' rep ' + r.ordinal} write={value => edit(p.athlete_id, r, { value })}/>
                            {coach && <button className="rep-edit" aria-label={'Details for ' + name(p.athlete_id) + ' rep ' + r.ordinal} onClick={() => setDetail({ a: p.athlete_id, r })}>Details</button>}
                            </div>;
                        })}
                    </div>
                    <small>Fastest {stats.fastest?.toFixed(2) ?? '—'} s · Average {stats.average?.toFixed(2) ?? '—'} s · {stats.metres} m completed</small>
                    </section>;
                })}
            </div>
            </fieldset>;
        })}
        {coach && <footer>
        {session.status === 'Planned' && !s.results.some(r => r.session_id === session.id) && !s.modifications.some(r => r.session_id === session.id) && ps.every(p => !p.note && p.attendance === 'Unmarked') && <button onClick={editPlan}>Edit plan</button>}
        <button onClick={copy}><Icon name="copy"/>Duplicate</button>
        {session.status !== 'Completed' && <button className="primary" onClick={() => setReview(true)}>Review & complete</button>}
        </footer>}
        {review && <Modal title="Session review" close={() => setReview(false)}>
            {ps.map(p => {
                const rows = bs.flatMap(b => planned(s, b, p.athlete_id).map(r => get(p.athlete_id, r.id)?.value ?? ''));
                return <p key={p.id}>{name(p.athlete_id)} · {p.attendance} · {rows.filter(Boolean).length}/{rows.length} recorded</p>;
            })}
        <button className="primary" onClick={finish}>Complete session</button>
        </Modal>}
        {detail && <Modal title={'Rep ' + detail.r.ordinal + ' · ' + name(detail.a)} close={() => setDetail(null)}>
        <form onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const value = String(f.get('value')).trim();
                if (!valid(value)) {
                    alert('Enter a time, DNS, DNF, Skipped, or leave empty.');
                    return;
                }
                if (await edit(detail.a, detail.r, { value, note: String(f.get('note')), wind: String(f.get('wind')), method: String(f.get('method')) })) {
                    sessionStorage.removeItem(draftPrefix + detail.a + ':' + detail.r.id);
                    setDetail(null);
                    setVersion(version + 1);
                }
            }}>
            {(['value', 'note', 'wind', 'method'] as const).map((k, i) => <Field key={k} label={['Time or status', 'Repetition note', 'Wind (m/s)', 'Timing method'][i]}>
                {k === 'method' ? <select name={k} defaultValue={get(detail.a, detail.r.id)?.method}>
                    {['Unspecified', 'Hand', 'FAT', 'Electronic gates'].map(m => <option key={m}>
                    {m}
                    </option>)}
                </select> : <input name={k} list={k === 'value' ? 'statuses' : undefined} defaultValue={get(detail.a, detail.r.id)?.[k] ?? ''}/>}
            </Field>)}
        <datalist id="statuses">
        <option>DNS</option>
        <option>DNF</option>
        <option>Skipped</option>
        </datalist>
        <footer>
        <button className="primary">Save repetition</button>
        </footer>
        </form>
        </Modal>}</>;
}
