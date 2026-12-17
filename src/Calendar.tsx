import React, { useState } from 'react';
import { dateKey, offset, type State, type Session } from './model.ts';
import { Icon, fmt } from './ui.tsx';
export function Calendar({ s, open, create, coach }: {
    s: State;
    open: (x: Session) => void;
    create: (day: string) => void;
    coach: boolean;
}) {
    const [day, setDay] = useState(dateKey());
    const [month, setMonth] = useState(false);
    const [filter, setFilter] = useState('');
    const first = month ? day.slice(0, 8) + '01' : day;
    const start = offset(first, -((new Date(first + 'T12:00').getDay() + 6) % 7));
    const days = Array.from({ length: month ? 42 : 7 }, (_, i) => offset(start, i));
    function jump(dir: number) {
        if (!month)
            setDay(offset(day, dir * 7));
        else {
            const d = new Date(first + 'T12:00');
            d.setMonth(d.getMonth() + dir);
            setDay(dateKey(d));
        }
    }
    return <><div className="toolbar">
    <button aria-label="Previous period" onClick={() => jump(-1)}>
    <Icon name="prev"/>
    </button>
    <strong>
    {fmt(day, { month: 'long', year: 'numeric' })}
    </strong>
    <button aria-label="Next period" onClick={() => jump(1)}>
    <Icon name="next"/>
    </button>
    <button onClick={() => setDay(dateKey())}>Today</button>
    <select aria-label="Calendar view" value={month ? 'Month' : 'Week'} onChange={e => setMonth(e.target.value === 'Month')}>
    <option>Week</option>
    <option>Month</option>
    </select>
    <select aria-label="Calendar filter" value={filter} onChange={e => setFilter(e.target.value)}>
    <option value="">All assignments</option>
    <optgroup label="Groups">
        {[...new Set(s.sessions.map(x => x.group_name))].map(g => <option key={g} value={'g:' + g}>
        {g}
        </option>)}
    </optgroup>
    <optgroup label="Athletes">
        {s.athletes.map(a => <option key={a.id} value={a.id}>
        {a.name}
        </option>)}
    </optgroup>
    </select>
    </div><div className={'calendar ' + (month ? 'month' : '')}>
        {days.map(d => <section className={d === dateKey() ? 'current' : ''} key={d}>
        <div className="row spread">
        <b>
        {fmt(d, { weekday: 'short', day: 'numeric' })}
        </b>
            {coach && <button aria-label={'Plan session ' + d} onClick={() => create(d)}>
            <Icon name="plus" size={14}/>
            </button>}
        </div>
        {s.sessions.filter(x => x.day === d && (!filter || filter === 'g:' + x.group_name || s.participants.some(p => p.session_id === x.id && p.athlete_id === filter))).sort((a, b) => a.start_time.localeCompare(b.start_time)).map(x => <button className="calendar-session" key={x.id} onClick={() => open(x)}>{x.start_time.slice(0, 5)} · {x.title}</button>)}
            {s.competitions.filter(c => c.day === d).map(c => <p key={c.id}>
            <Icon name="flag" size={14}/>
            {c.name}
            </p>)}
        </section>)}
    </div></>;
}
