import { empty, uid, dateKey, offset, addSession, block } from './model.ts';
export function fictional() {
    const s = empty();
    const today = dateKey();
    for (const [i, name] of ['Mara Vale', 'Theo North', 'Iris Lake', 'Leo Arden', 'Nora Reed', 'Alex Moss', 'Eva Lane', 'Finn Ash', 'Ada Hill', 'Remy Fox', 'Skye West', 'Jude Oak'].entries())
        s.athletes.push({ id: uid(), name, discipline: i < 4 ? '200 m / 400 m' : i < 9 ? '60 m / 100 m' : 'Multi-event', archived: false });
    for (const [i, name] of ['Long sprints', 'Short sprints', 'Combined events'].entries()) {
        const id = uid();
        s.groups.push({ id, name });
        s.athletes.slice([0, 4, 9][i], [4, 9, 12][i]).forEach(a => s.group_members.push({ id: uid(), athlete_id: a.id, group_id: id }));
    }
    function make(i: number, day: string, done = false) {
        const g = s.groups[i];
        const b = { ...block(), name: ['300 m intervals', '60 m starts', 'Mobility circuit'][i], distance: [300, 60, 0][i], reps: [3, 5, 1][i], recovery: ['8 min', '5 min', ''][i], category: ['Special endurance', 'Starts and acceleration', 'Recovery'][i] };
        const id = uid();
        addSession(s, { id, title: ['Speed endurance', 'Acceleration & starts', 'Recovery & mobility'][i], day, start_time: ['09:00', '11:30', '16:00'][i], location: ['Outdoor track', 'Sprint straight', 'Training studio'][i], objective: '', status: done ? 'Completed' : i === 0 ? 'Ongoing' : 'Planned', group_name: g.name }, s.group_members.filter(x => x.group_id === g.id).map(x => x.athlete_id), [b]);
        if (done) {
            s.participants.filter(x => x.session_id === id).forEach((p, j) => {
                p.attendance = 'Present';
                s.reps.filter(r => r.session_id === id).forEach(r => s.results.push({ id: uid(), athlete_id: p.athlete_id, session_id: id, rep_id: r.id, value: ((i ? 7.2 : 40.1) + j * .16 + r.ordinal * .09).toFixed(2), method: 'Hand', wind: '', note: '' }));
            });
        }
    }
    for (let i = 0; i < 3; i++)
        make(i, today);
    for (const [i, d] of [[0, -6], [1, -5], [0, -3], [1, -2], [0, -1]])
        make(i, offset(today, d), true);
    s.competitions.push({ id: uid(), name: 'Winter Indoor Meet', day: offset(today, 12), location: 'City Athletics Arena' });
    return s;
}
