import React, { useState } from 'react';
import { Field, Icon, Modal, fmt } from './ui.tsx';
import { uid, records, dateKey, type State, type Athlete, type Group, type Session } from './model.ts';
import type { Save } from './Builder.tsx';
export function History({ s, athlete }: {
    s: State;
    athlete?: string;
}) {
    const [filter, setFilter] = useState('');
    const all = records(s).filter(r => r.value && (!athlete || r.athlete_id === athlete));
    const rows = all.filter(r => !filter || r.distance === Number(filter));
    function csv() {
        const quote = (v: unknown) => {
            let a = String(v ?? '');
            if (/^[=+@\-\s]/.test(a))
                a = "'" + a;
            return '"' + a.replaceAll('"', '""') + '"';
        };
        const data = [['Date', 'Session', 'Athlete', 'Block', 'Distance (m)', 'Repetition', 'Time or status', 'Method', 'Wind', 'Note'], ...rows.map(r => [r.day, r.title, r.athlete, r.block, r.distance, r.ordinal, r.value, r.method, r.wind, r.note])];
        const url = URL.createObjectURL(new Blob([data.map(row => row.map(quote).join(',')).join('\r\n')], { type: 'text/csv' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = 'training-results.csv';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
    }
    return <><div className="toolbar">
    <select aria-label="Distance filter" value={filter} onChange={e => setFilter(e.target.value)}>
    <option value="">All distances</option>
    {[...new Set(all.map(r => r.distance))].map(d => <option key={d} value={d}>{d} m</option>)}
    </select>
    <button disabled={!rows.length} onClick={csv}><Icon name="download"/>Export CSV</button>
    </div>{rows.length ? <div className="table-scroll">
        <table>
        <thead>
        <tr>
            {['Athlete / session', 'Date', 'Distance', 'Rep', 'Result', 'Timing'].map(t => <th key={t}>
            {t}
            </th>)}
        </tr>
        </thead>
        <tbody>
            {rows.map(r => <tr key={r.id}>
            <td>
            <strong>
            {r.athlete}
            </strong>
            <small>{r.title} · {r.block}</small>
            </td>
            <td>
            {fmt(r.day)}
            </td>
            <td>{r.distance} m</td>
            <td>
            {r.ordinal}
            </td>
            <td>
            {r.value}
            </td>
            <td>
            {r.method}
            {r.wind && ' · ' + r.wind + ' m/s'}
            </td>
            </tr>)}
        </tbody>
        </table>
        </div> : <p className="empty">No recorded training results.</p>}</>;
}
export function Profile({ s, a, open }: {
    s: State;
    a: Athlete;
    open: (x: Session) => void;
}) {
    const ps = s.participants.filter(p => p.athlete_id === a.id);
    return <><p className="muted">{a.discipline} · {s.groups.filter(g => s.group_members.some(m => m.group_id === g.id && m.athlete_id === a.id)).map(g => g.name).join(', ') || 'No group'}</p><h3>Training history</h3>{ps.length ? ps.map(p => {
            const x = s.sessions.find(x => x.id === p.session_id)!;
            return <button className="list-item" key={p.id} onClick={() => open(x)}>
            <span>
            {x.title}
            <small>{fmt(x.day)} · {p.attendance}{p.note && ' · ' + p.note}</small>
            </span>
            <Icon name="next"/>
            </button>;
        }) : <p>No assigned sessions.</p>}<h3>Individual results</h3><History s={s} athlete={a.id}/></>;
}
export function Roster({ s, save, show }: {
    s: State;
    save: Save;
    show: (a: Athlete) => void;
}) {
    const [editing, setEditing] = useState<Athlete | null>(null);
    const [filter, setFilter] = useState('');
    return <><div className="toolbar">
    <input placeholder="Search athletes" aria-label="Search athletes" value={filter} onChange={e => setFilter(e.target.value)}/>
    <button className="primary" onClick={() => setEditing({ id: uid(), name: '', discipline: '', archived: false })}><Icon name="plus"/>Add athlete</button>
    </div>{s.athletes.filter(a => a.name.toLowerCase().includes(filter.toLowerCase())).map((a, i) => <div className="list-item" key={a.id}>
        <button className="identity" onClick={() => show(a)}>
        <span className={'avatar a' + i % 3}>
        {a.name.split(' ').map(x => x[0]).slice(0, 2).join('')}
        </span>
        <span>
        {a.name}
        <small>
        {a.discipline}
        {a.archived && ' · Archived'}
        </small>
        </span>
        </button>
        <button onClick={() => setEditing({ ...a })}>Edit</button>
        </div>)}{editing && <Modal title={s.athletes.some(a => a.id === editing.id) ? 'Edit athlete' : 'Add athlete'} close={() => setEditing(null)}>
        <form onSubmit={async (e) => {
                e.preventDefault();
                if (await save(data => {
                    const a = data.athletes.find(a => a.id === editing.id);
                    if (a)
                        Object.assign(a, editing);
                    else
                        data.athletes.push(editing);
                }))
                    setEditing(null);
            }}>
        <Field label="Athlete name">
        <input required pattern=".*\S.*" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })}/>
        </Field>
        <Field label="Primary disciplines">
        <input value={editing.discipline} onChange={e => setEditing({ ...editing, discipline: e.target.value })}/>
        </Field>
        <label className="check"><input type="checkbox" checked={editing.archived} onChange={e => setEditing({ ...editing, archived: e.target.checked })}/>Archived</label>
        <footer>
        <button className="primary">Save athlete</button>
        </footer>
        </form>
        </Modal>}</>;
}
export function Groups({ s, save }: {
    s: State;
    save: Save;
}) {
    const [g, setGroup] = useState<Group | null>(null);
    const [ids, setMembers] = useState<string[]>([]);
    function edit(g: Group) {
        setGroup({ ...g });
        setMembers(s.group_members.filter(x => x.group_id === g.id).map(x => x.athlete_id));
    }
    return <><button className="primary" onClick={() => edit({ id: uid(), name: '' })}><Icon name="plus"/>New group</button>{s.groups.map(g => <button className="list-item" key={g.id} onClick={() => edit(g)}>
        <span>
        {g.name}
        <small>{s.group_members.filter(x => x.group_id === g.id).length} athletes</small>
        </span>
        <Icon name="next"/>
        </button>)}{g && <Modal title="Training group" close={() => setGroup(null)}>
        <form onSubmit={async (e) => {
                e.preventDefault();
                if (await save(d => {
                    const old = d.groups.find(x => x.id === g.id);
                    if (old)
                        old.name = g.name;
                    else
                        d.groups.push(g);
                    d.group_members = d.group_members.filter(m => m.group_id !== g.id || ids.includes(m.athlete_id));
                    for (const a of ids)
                        if (!d.group_members.some(m => m.group_id === g.id && m.athlete_id === a))
                            d.group_members.push({ id: uid(), group_id: g.id, athlete_id: a });
                }))
                    setGroup(null);
            }}>
        <Field label="Group name">
        <input required value={g.name} onChange={e => setGroup({ ...g, name: e.target.value })}/>
        </Field>
        <div className="checks">
            {s.athletes.map(a => <label key={a.id}>
            <input type="checkbox" checked={ids.includes(a.id)} onChange={e => setMembers(e.target.checked ? [...ids, a.id] : ids.filter(x => x !== a.id))}/>
            {a.name}
            </label>)}
        </div>
        <footer>
        <button className="primary">Save group</button>
        </footer>
        </form>
        </Modal>}</>;
}
export function Meets({ s, save }: {
    s: State;
    save: Save;
}) {
    const [show, setShow] = useState(false);
    return <><button className="primary" onClick={() => setShow(true)}><Icon name="plus"/>Add competition</button>{[...s.competitions].sort((a, b) => a.day.localeCompare(b.day)).map(c => <div className="list-item" key={c.id}>
        <strong>
        {c.name}
        <small>
        {c.location}
        </small>
        </strong>
        <span>
        {fmt(c.day)}
        </span>
        </div>)}{show && <Modal title="New competition" close={() => setShow(false)}>
        <form onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                if (await save(d => {
                    d.competitions.push({ id: uid(), name: String(f.get('name')), location: String(f.get('location')), day: String(f.get('day')) });
                }))
                    setShow(false);
            }}>
        <Field label="Competition name">
        <input name="name" required/>
        </Field>
        <Field label="Date">
        <input type="date" name="day" defaultValue={dateKey()} required/>
        </Field>
        <Field label="Venue">
        <input name="location"/>
        </Field>
        <footer>
        <button className="primary">Save competition</button>
        </footer>
        </form>
        </Modal>}</>;
}
