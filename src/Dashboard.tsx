import React, { useState } from 'react';
import { dateKey, offset, records, seconds, type State, type Session } from './model.ts';
import { Badge, Icon, Track, fmt, type Page } from './ui.tsx';
const runningCategories = new Set(['Sprinting','Speed endurance','Special endurance','Tempo running','Hurdles','Starts and acceleration','Endurance running']);
export function SessionCard({ s, x, open }: {
    s: State;
    x: Session;
    open: () => void;
}) {
    const b = s.blocks.find(b => b.session_id === x.id);
    const tone = b?.category === 'Recovery' ? 2 : b?.category === 'Starts and acceleration' ? 1 : 0;
    const n = s.participants.filter(p => p.session_id === x.id).length;
    return <button className={'session-card tone' + tone} onClick={open}>
    <div className="cardbody">
    <div className="card-kicker">
    <span className="category">
    <i />
    {b?.category ?? 'Session'}
    </span>
    <Badge status={x.status}/>
    </div>
    <h3>
    {x.title}
    </h3>
    <p className="prescription">
    {b && <>{b.sets > 1 && b.sets + ' sets · '}{b.distance ? b.reps + ' × ' + b.distance + ' m' : b.name}{b.recovery && <span> · {b.recovery} recovery</span>}</>}
    </p>
    <div className="meta">
    <span>
    <Icon name="clock" size={14}/>
    {x.start_time.slice(0, 5)}
    </span>
    <span>
    <Icon name="pin" size={14}/>
    {x.location || 'Unspecified'}
    </span>
    <span>
    <Icon name="Athletes" size={14}/>
    {n}
    {n === 1 ? 'athlete' : 'athletes'}
    </span>
    </div>
    </div>
    <div className="tile">
    <Track tone={tone}/>
    <b>
    {String(tone + 1).padStart(2, '0')}
    </b>
    </div>
    </button>;
}
export function Dashboard({ s, coach, day, open, go, newSession }: {
    s: State;
    coach: boolean;
    day: string;
    open: (x: Session) => void;
    go: (p: Page) => void;
    newSession: () => void;
}) {
    const [range, setRange] = useState(7);
    const list = s.sessions.filter(x => x.day === day).sort((a, b) => a.start_time.localeCompare(b.start_time));
    const members = new Set(s.participants.filter(p => list.some(x => x.id === p.session_id)).map(x => x.athlete_id));
    const rows = records(s).filter(r => runningCategories.has(r.category));
    const days = Array.from({ length: range }, (_, i) => offset(day, i - range + 1));
    const volume = days.map(d => rows.filter(r => r.day === d && seconds(r.value) !== null).reduce((a, r) => a + r.distance, 0) / 1000);
    const total = volume.reduce((a, b) => a + b, 0);
    const highest = Math.max(1, ...volume);
    const meet = [...s.competitions].filter(c => c.day >= day).sort((a, b) => a.day.localeCompare(b.day))[0];
    return <><div className="hero">
    <div className="hero-content">
    <div className="eyebrow">
    <span className="live-dot"/>
    {fmt(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
    </div>
    <h1>
    {coach ? 'Training overview' : 'Today’s training'}
    </h1>
    <p>
    {coach ? 'Your team’s daily training notebook.' : 'Your assigned sessions and personal results.'}
    </p>
    </div>
    <div className="hero-art">
    <div className="lane-numbers">04　03　02　01</div>
    <Track />
    </div>
    </div>
    <div className="metrics">
        {[['Calendar', 'Today’s sessions', list.length, 'Scheduled today'], ['Athletes', 'Athletes assigned', members.size, 'Across today’s sessions'], ['activity', 'Completed sessions', list.filter(x => x.status === 'Completed').length, 'Of ' + list.length + ' scheduled']].map(([icon, label, value, sub]) => <div className="metric" key={label}>
        <div>
        <Icon name={icon as 'Calendar'}/>
        <span>
        {label}
        </span>
        </div>
        <strong>
        {String(value).padStart(2, '0')}
        </strong>
        <small>
        {sub}
        </small>
        </div>)}
    </div>
    <div className="dashboard-cols">
    <section>
    <div className="section-head">
    <div className="eyebrow">Daily plan</div>
    <div className="row spread">
    <h2>Today’s sessions</h2>
    {coach && <button className="primary" onClick={newSession}><Icon name="plus" size={16}/>New session</button>}
    </div>
    </div>
    <div className="session-list">
    {list.map(x => <SessionCard key={x.id} s={s} x={x} open={() => open(x)}/>)}
    {!list.length && <p className="empty">No sessions scheduled for today.</p>}
    </div>
    <button className="textbtn" onClick={() => go('Calendar')}>Open training calendar <Icon name="arrow" size={14}/></button>
    </section>

    <aside className="insights">
    <div className="panel volume">
    <div className="row spread">
    <span className="eyebrow"><Icon name="activity" size={14}/>Training load</span>
    <select aria-label="Volume period" value={range} onChange={e => setRange(Number(e.target.value))}>
    <option value="7">7 days</option>
    <option value="14">14 days</option>
    </select>
    </div>
    <h3>Running volume</h3>
    <div className="big">
    {total.toFixed(1)}
    <small>km</small>
    </div>
    <small>Completed distance</small>
    <div className="bars" aria-label="Completed distance by date">
        {days.map((d, i) => <div key={d} title={fmt(d) + ' · ' + volume[i].toFixed(2) + ' km'}>
        <div className="bar-rail">
        <i style={{ height: volume[i] / highest * 91 + '%' }}/>
        </div>
        <em>
        {range === 7 ? fmt(d, { weekday: 'narrow' }) : d.slice(-2)}
        </em>
        </div>)}
    </div>
    </div>

    <div className="panel meet">
    <span className="eyebrow"><Icon name="flag" size={14}/>Next competition</span>
        {meet ? <><div className="meet-info">
        <div className="datebox">
        <small>
        {fmt(meet.day, { month: 'short' })}
        </small>
        <b>
        {meet.day.slice(-2)}
        </b>
        </div>
        <div>
        <h4>
        {meet.name}
        </h4>
        <small>
        {meet.location}
        </small>
        </div>
        </div><div className="row spread">
        <small>In {Math.round((Date.parse(meet.day) - Date.parse(dateKey())) / 86400000)} days</small>
        <button aria-label="View competition schedule" onClick={() => go(coach ? 'Competitions' : 'Calendar')}>
        <Icon name="arrow" size={16}/>
        </button>
        </div></> : <p className="muted">No upcoming competitions.</p>}
    </div>
    </aside>
    </div></>;
}
