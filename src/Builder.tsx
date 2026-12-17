import React, { useState } from 'react';
import { addSession, block, categories, uid, type Block, type State, type Session } from './model.ts';
import { Field, Icon } from './ui.tsx';
export type Save = (change: (s: State) => void) => Promise<boolean>;
export function Builder({ s, day, save, done, copy, editing }: {
    s: State;
    day: string;
    save: Save;
    done: () => void;
    copy?: Session;
    editing?: boolean;
}) {
    const [blocks, setBlocks] = useState<Block[]>(copy ? s.blocks.filter(b => b.session_id === copy.id) : [block()]);
    const [ids, setParticipants] = useState<string[]>(copy ? s.participants.filter(p => p.session_id === copy.id && !s.athletes.find(a => a.id === p.athlete_id)?.archived).map(p => p.athlete_id) : []);
    const [group, setGroup] = useState(copy?.group_name ?? '');
    function edit(i: number, values: Partial<Block>) {
        setBlocks(bs => bs.map((b, j) => i === j ? { ...b, ...values } : b));
    }
    return <form onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const v = (k: string) => String(f.get(k) || '').trim();
            if (await save(data => {
                if (editing && copy) {
                    if (data.sessions.find(x => x.id === copy.id)?.status !== 'Planned' || data.modifications.some(x => x.session_id === copy.id) || data.results.some(x => x.session_id === copy.id) || data.participants.some(x => x.session_id === copy.id && (x.note || x.attendance !== 'Unmarked')))
                        throw Error('Recording has begun. Duplicate this session to replan.');
                    data.reps = data.reps.filter(x => x.session_id !== copy.id);
                    data.blocks = data.blocks.filter(x => x.session_id !== copy.id);
                    data.participants = data.participants.filter(x => x.session_id !== copy.id);
                    data.sessions = data.sessions.filter(x => x.id !== copy.id);
                }
                addSession(data, { id: editing && copy ? copy.id : uid(), title: v('title'), day: v('day'), start_time: v('time'), location: v('location'), objective: v('objective'), status: 'Planned', group_name: group || 'Individual assignment' }, ids, blocks);
            }))
                done();
        }}>

    <Field label="Session name">
    <input name="title" defaultValue={copy?.title} placeholder="e.g. Speed endurance" required pattern=".*\S.*"/>
    </Field>
    <div className="fields">
    <Field label="Date">
    <input type="date" name="day" defaultValue={day} required/>
    </Field>
    <Field label="Start time">
    <input type="time" name="time" defaultValue={copy?.start_time ?? '09:00'} required/>
    </Field>
    </div>
    <Field label="Location">
    <input name="location" defaultValue={copy?.location}/>
    </Field>
    <Field label="Training objective">
    <input name="objective" defaultValue={copy?.objective}/>
    </Field>

    <h3>Participants <small>{ids.length} selected</small></h3>
    <Field label="Select a training group">
    <select value={group} onChange={e => {
            const g = s.groups.find(g => g.name === e.target.value);
            setGroup(g?.name ?? '');
            setParticipants(g ? s.group_members.filter(x => x.group_id === g.id && s.athletes.some(a => a.id === x.athlete_id && !a.archived)).map(x => x.athlete_id) : []);
        }}>
    <option value="">Individual assignment</option>
        {s.groups.map(g => <option key={g.id}>
        {g.name}
        </option>)}
    </select>
    </Field>

    <div className="checks">
        {s.athletes.filter(a => !a.archived).map(a => <label key={a.id}>
        <input type="checkbox" checked={ids.includes(a.id)} onChange={e => setParticipants(e.target.checked ? [...ids, a.id] : ids.filter(x => x !== a.id))}/>
        {a.name}
        </label>)}
    </div>

        {blocks.map((b, i) => <fieldset key={b.id}>
        <legend>Block {i + 1}</legend>
        <Field label="Exercise name">
        <input required value={b.name} onChange={e => edit(i, { name: e.target.value })}/>
        </Field>
        <Field label="Training category">
        <select value={b.category} onChange={e => edit(i, { category: e.target.value })}>
            {categories.map(c => <option key={c}>
            {c}
            </option>)}
        </select>
        </Field>
        <div className="fields">
            {(['distance', 'reps', 'sets'] as const).map((k, j) => <Field key={k} label={['Distance (m)', 'Repetitions', 'Sets'][j]}>
            <input required type="number" min={j ? 1 : 0} max={j === 1 ? 100 : j === 2 ? 20 : undefined} value={b[k]} onChange={e => edit(i, { [k]: Number(e.target.value) })}/>
            </Field>)}
        </div>
        <div className="fields">
        <Field label="Rep recovery">
        <input value={b.recovery} onChange={e => edit(i, { recovery: e.target.value })}/>
        </Field>
        <Field label="Set recovery">
        <input value={b.set_recovery} onChange={e => edit(i, { set_recovery: e.target.value })}/>
        </Field>
        </div>
        <details>
        <summary>Targets and instructions</summary>
            {(['target', 'intensity', 'weight', 'instructions'] as const).map((k, j) => <Field key={k} label={['Target time', 'Intensity', 'Weight (kg)', 'Instructions and notes'][j]}>
            <input value={b[k]} onChange={e => edit(i, { [k]: e.target.value })}/>
            </Field>)}
        </details>
        {blocks.length > 1 && <button type="button" onClick={() => setBlocks(blocks.filter((_, j) => j !== i))}>Remove block</button>}
        </fieldset>)}

    <button type="button" onClick={() => setBlocks([...blocks, block()])}><Icon name="plus"/>Add block</button>
    <footer>
    <button className="primary" disabled={!ids.length}>Save session</button>
    </footer>
    </form>;
}
