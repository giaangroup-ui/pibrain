import { h, toast } from '../util.js';
import { card, icon, formDialog, safe, progress, stat, empty, segmented } from '../ui.js';
import { tasksInfo, habitsInfo } from '../calc.js';
import { fmtDate, ymd, toMin, longDate } from '../fmt.js';
import { SCHEDULE } from '../charter.js';

const TASK_F = [{ k: 'title', label: 'Việc cần làm', required: true, full: true }, { k: 'due', label: 'Hạn', type: 'date' },
  { k: 'status', label: 'Trạng thái', type: 'select', options: [['todo', 'Chưa làm'], ['doing', 'Đang làm'], ['done', 'Xong']], blank: false },
  { k: 'area', label: 'Thuộc', type: 'select', options: ['GA', 'HP-DESIGN', 'GG', 'Tài chính', 'Đầu tư', 'Cá nhân', 'Gia đình', 'Học tập'] },
  { k: 'note', label: 'Ghi chú', type: 'textarea', rows: 2 }];

export function currentBlock(now = new Date()) {
  const m = now.getHours() * 60 + now.getMinutes();
  return SCHEDULE.findIndex((s) => { const a = toMin(s.from), b = toMin(s.to); return a < b ? m >= a && m < b : m >= a || m < b; });
}

export function scheduleView({ db, store, params, go }) {
  const t = tasksInfo(db), hb = habitsInfo(db), today = ymd();
  const cur = currentBlock();
  const filter = ['open', 'done', 'all'].includes(params.f) ? params.f : 'open';
  const editTask = (x, defaults = { status: 'todo' }) => formDialog({ title: x ? 'Sửa việc' : 'Thêm việc', fields: TASK_F, values: x || defaults, onDelete: x ? () => store.remove(x) : null })
    .then((v) => v && safe(() => (x ? store.update(x, { ...v, done_at: v.status === 'done' ? (x.done_at || today) : null }) : store.add('task', v)), 'Đã lưu việc'));
  const toggleDone = (x) => safe(() => store.update(x, { status: x.status === 'done' ? 'todo' : 'done', done_at: x.status === 'done' ? null : today }));
  const toggleTop = (x) => {
    if (x.top3 !== today && t.top3.length >= 3) return toast('Chỉ chọn tối đa 3 việc quan trọng nhất mỗi ngày');
    return safe(() => store.update(x, { top3: x.top3 === today ? null : today }));
  };
  const habit = hb.today;
  const editHabit = () => formDialog({ title: `Kỷ luật hôm nay · ${fmtDate(today)}`, values: habit || { date: today }, fields: [
    { k: 'date', label: 'Ngày', type: 'date', required: true },
    { k: 'wake', label: 'Giờ thức dậy (mục tiêu 05:30)', type: 'time' },
    { k: 'sleep', label: 'Giờ đi ngủ tối nay (mục tiêu 22:30)', type: 'time' },
    { k: 'exercise_min', label: 'Vận động (phút)', type: 'number', min: 0, max: 600 },
    { k: 'family', label: 'Có thời gian chất lượng cho gia đình', type: 'check' },
    { k: 'note', label: 'Ghi chú', type: 'textarea', rows: 2 }] }).then((v) => {
    if (!v) return; const ex = db.habit.find((x) => x.date === v.date);
    return safe(() => (ex ? store.update(ex, v) : store.add('habit', v)), 'Đã ghi kỷ luật');
  });

  const taskRow = (x) => h('li', { class: 'task' + (x.status === 'done' ? ' done' : '') + (x.due && x.due < today && x.status !== 'done' ? ' overdue' : '') },
    h('button', { class: 'tick', 'aria-label': x.status === 'done' ? 'Bỏ đánh dấu xong' : 'Đánh dấu xong', onclick: () => toggleDone(x) }, x.status === 'done' ? icon('check') : null),
    h('button', { class: 'task-body', onclick: () => editTask(x) }, h('span', { class: 'task-t' }, x.title), h('small', {}, [x.status === 'doing' ? 'Đang làm' : null, x.area, x.due ? 'hạn ' + fmtDate(x.due) : null].filter(Boolean).join(' · '))),
    x.status !== 'done' ? h('button', { class: 'star' + (x.top3 === today ? ' on' : ''), 'aria-label': 'Việc quan trọng hôm nay', title: '3 việc quan trọng nhất hôm nay', onclick: () => toggleTop(x) }, icon('star')) : null);
  const tasks = db.task.filter((x) => (filter === 'open' ? x.status !== 'done' : filter === 'done' ? x.status === 'done' : true))
    .sort((a, b) => (a.status === 'done') - (b.status === 'done') || (a.due || '9999').localeCompare(b.due || '9999'));

  return h('div', { class: 'view' },
    h('div', { class: 'view-head' }, h('h1', {}, 'Lịch & kỷ luật'), h('button', { class: 'btn sm primary', onclick: () => editTask(null) }, icon('plus'), 'Thêm việc')),
    h('p', { class: 'muted' }, longDate()),
    h('div', { class: 'grid2' },
      card('★ 3 việc quan trọng nhất hôm nay',
        t.top3.length ? h('ul', { class: 'tasks' }, t.top3.map(taskRow)) : h('p', { class: 'muted sm' }, 'Bấm ★ ở việc bên dưới để chọn (tối đa 3).'),
        t.overdue.length ? h('p', { class: 'callout bad sm' }, `${t.overdue.length} việc quá hạn`) : null,
        t.dueSoon.length ? h('p', { class: 'hint' }, `${t.dueSoon.length} việc đến hạn trong 7 ngày`) : null),
      card('Kỷ luật sinh hoạt',
        h('div', { class: 'stats' }, stat('Dậy hôm nay', habit?.wake || '—', 'mục tiêu 05:30', habit?.wake && toMin(habit.wake) <= toMin('05:45') ? 'good' : ''),
          stat('Ngủ', habit?.sleep || '—', 'mục tiêu 22:30'), stat('Vận động tuần', `${hb.exercise ?? 0}′`, '/150 phút', (hb.exercise ?? 0) >= 150 ? 'good' : ''), stat('Ngày cho gia đình', `${hb.family}`, 'tuần này')),
        progress(hb.exerciseP, { tone: 'green' }),
        h('div', { class: 'muted sm' }, `7 ngày qua: dậy đúng giờ ${hb.wakeOk}/${hb.wakeN} · ngủ đúng giờ ${hb.sleepOk}/${hb.sleepN}${hb.sleepAvg ? ` · ngủ TB ${hb.sleepAvg.toFixed(1).replace('.', ',')} giờ` : ''}`),
        h('button', { class: 'btn sm primary', onclick: editHabit }, icon('check'), habit ? 'Cập nhật hôm nay' : 'Ghi hôm nay'))),
    card('Lịch sinh hoạt chuẩn', h('ol', { class: 'timeline' }, SCHEDULE.map((s, i) => h('li', { class: i === cur ? 'now' : '' }, h('span', { class: 'tl-time' }, s.from + (s.to && s.from !== '22:30' ? '–' + s.to : '')), h('span', { class: 'tl-t' }, s.title), i === cur ? h('span', { class: 'badge now' }, 'Bây giờ') : null)))),
    h('div', { class: 'card-head sec' }, h('h2', {}, 'Danh sách việc'), segmented([['open', `Chưa xong (${t.open.length})`], ['done', 'Đã xong'], ['all', 'Tất cả']], filter, (k) => go('lich', { f: k }))),
    tasks.length ? h('ul', { class: 'tasks card' }, tasks.map(taskRow)) : empty(filter === 'done' ? 'Chưa có việc nào xong.' : 'Chưa có việc nào.', h('button', { class: 'btn sm primary', onclick: () => editTask(null) }, icon('plus'), 'Thêm việc')));
}
