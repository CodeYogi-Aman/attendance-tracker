/**
 * =========================================================
 * Attendance Tracker - Theory, Practical, Calendar & Analytics
 * File: script.js
 * =========================================================
 */

const SUBJECTS_KEY = 'attendance_tracker_subjects_v3';
const LOGS_KEY = 'attendance_tracker_logs_v3';
const THEME_KEY = 'attendance_tracker_theme_v3';

let subjects = [];
// Structure: { "YYYY-MM-DD": { [subjectId]: 'present' | 'absent' | 'holiday' } }
let dateLogs = {};
let selectedFilter = 'all'; // 'all' | 'theory' | 'practical' | '<subjectId>'

// Calendar Navigation & Selected Date State
const nowDate = new Date();
let calYear = nowDate.getFullYear();
let calMonth = nowDate.getMonth(); // 0-11
let selectedDateKey = toDateKey(nowDate);
let toastTimer = null;

// Format Date -> "YYYY-MM-DD"
function toDateKey(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

// Format "YYYY-MM-DD" -> "05 - December - 2026"
function formatReadableDate(dateKey) {
    const [y, m, d] = dateKey.split('-').map(Number);
    const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const dayStr = String(d).padStart(2, '0');
    return `${dayStr} - ${months[m - 1]} - ${y}`;
}

// Default Sample Subjects (Theory + Practical)
const DEFAULT_SUBJECTS = [
    {
        id: 'subj-theory-1',
        name: 'Data Structures & Algorithms',
        type: 'theory',
        attended: 12,
        total: 15,
        target: 75
    },
    {
        id: 'subj-practical-1',
        name: 'DBMS & SQL Practical Lab',
        type: 'practical',
        attended: 6,
        total: 8,
        target: 75
    }
];

// Generate sample calendar marks for the past few days on first load
function generateInitialLogs() {
    const logs = {};
    const base = new Date();
    const y = base.getFullYear();
    const m = base.getMonth();
    const d = base.getDate();

    const offsets = [
        { offset: -4, status1: 'present', status2: 'present' },
        { offset: -3, status1: 'absent', status2: 'present' },
        { offset: -2, status1: 'present', status2: 'holiday' },
        { offset: -1, status1: 'present', status2: 'present' }
    ];

    offsets.forEach(item => {
        if (d + item.offset >= 1) {
            const key = toDateKey(new Date(y, m, d + item.offset));
            logs[key] = {
                'subj-theory-1': item.status1,
                'subj-practical-1': item.status2
            };
        }
    });
    return logs;
}

// Boot Application
window.addEventListener('DOMContentLoaded', () => {
    initTheme();
    loadState();
    bindEvents();
    renderAll();
});

// Theme Management
function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = saved ? saved === 'dark' : prefersDark;
    document.documentElement.classList.toggle('dark', isDark);
    updateThemeIcons(isDark);
}

function updateThemeIcons(isDark) {
    document.getElementById('sunIcon').classList.toggle('hidden', !isDark);
    document.getElementById('moonIcon').classList.toggle('hidden', isDark);
}

// Load & Save LocalStorage
function loadState() {
    try {
        const rawSubj = localStorage.getItem(SUBJECTS_KEY);
        const rawLogs = localStorage.getItem(LOGS_KEY);
        if (rawSubj === null) {
            subjects = JSON.parse(JSON.stringify(DEFAULT_SUBJECTS));
            dateLogs = generateInitialLogs();
            saveState();
        } else {
            subjects = JSON.parse(rawSubj) || [];
            dateLogs = rawLogs ? (JSON.parse(rawLogs) || {}) : {};
        }
    } catch (err) {
        console.error('Storage load error:', err);
        subjects = [];
        dateLogs = {};
    }
}

function saveState() {
    try {
        localStorage.setItem(SUBJECTS_KEY, JSON.stringify(subjects));
        localStorage.setItem(LOGS_KEY, JSON.stringify(dateLogs));
    } catch (err) {
        console.error('Storage save error:', err);
    }
}

// Bind All UI Events
function bindEvents() {
    // Theme Toggle
    document.getElementById('themeToggleBtn').addEventListener('click', () => {
        const isDark = document.documentElement.classList.toggle('dark');
        localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
        updateThemeIcons(isDark);
    });

    // Active Subject / Category Dropdown
    document.getElementById('subjectSelector').addEventListener('change', (e) => {
        selectedFilter = e.target.value;
        renderAll();
    });

    // Delete Subject Button
    document.getElementById('deleteSubjectBtn').addEventListener('click', () => {
        const subj = subjects.find(s => s.id === selectedFilter);
        if (!subj) return;
        document.getElementById('confirmTitle').textContent = `Delete "${subj.name}"?`;
        document.getElementById('confirmDesc').textContent = 'This will remove the subject and its attendance history.';
        const modal = document.getElementById('confirmModal');
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    });

    document.getElementById('cancelConfirmBtn').addEventListener('click', () => {
        const modal = document.getElementById('confirmModal');
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    });

    document.getElementById('acceptConfirmBtn').addEventListener('click', () => {
        subjects = subjects.filter(s => s.id !== selectedFilter);
        Object.keys(dateLogs).forEach(dKey => {
            if (dateLogs[dKey][selectedFilter]) {
                delete dateLogs[dKey][selectedFilter];
            }
            if (Object.keys(dateLogs[dKey]).length === 0) {
                delete dateLogs[dKey];
            }
        });
        selectedFilter = 'all';
        saveState();
        renderAll();
        const modal = document.getElementById('confirmModal');
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        showToast('Subject deleted');
    });

    // Add Subject Modal
    document.getElementById('openAddModalBtn').addEventListener('click', () => {
        document.getElementById('addSubjectForm').reset();
        document.getElementById('addFormError').classList.add('hidden');
        const modal = document.getElementById('addSubjectModal');
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        document.getElementById('subjectNameInput').focus();
    });

    const closeAdd = () => {
        const modal = document.getElementById('addSubjectModal');
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    };
    document.getElementById('closeAddModalBtn').addEventListener('click', closeAdd);
    document.getElementById('cancelAddModalBtn').addEventListener('click', closeAdd);

    document.getElementById('addSubjectForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('subjectNameInput').value.trim();
        const type = document.querySelector('input[name="subjectType"]:checked').value;
        const attended = parseInt(document.getElementById('initAttendedInput').value, 10) || 0;
        const total = parseInt(document.getElementById('initTotalInput').value, 10) || 0;
        const target = parseInt(document.getElementById('initTargetInput').value, 10) || 75;

        if (attended > total) {
            document.getElementById('addFormError').classList.remove('hidden');
            return;
        }

        const newId = 'subj-' + Date.now();
        subjects.push({
            id: newId,
            name,
            type,
            attended,
            total,
            target: Math.min(100, Math.max(1, target))
        });

        selectedFilter = newId;
        saveState();
        closeAdd();
        renderAll();
        showToast(`Added ${name}`);
    });

    // Edit Total Attendance Modal (Box 1 Edit Button)
    document.getElementById('openEditCountsBtn').addEventListener('click', openEditCountsModal);
    document.getElementById('cancelEditModalBtn').addEventListener('click', () => {
        const modal = document.getElementById('editCountsModal');
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    });

    document.getElementById('editCountsForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const newAttended = parseInt(document.getElementById('editAttendedInput').value, 10) || 0;
        const newTotal = parseInt(document.getElementById('editTotalInput').value, 10) || 0;
        const newTarget = parseInt(document.getElementById('editTargetInput').value, 10) || 75;

        if (newAttended > newTotal) {
            document.getElementById('editFormError').classList.remove('hidden');
            return;
        }
        document.getElementById('editFormError').classList.add('hidden');

        const targetSubj = getTargetSubjectForAction();
        if (targetSubj) {
            targetSubj.attended = newAttended;
            targetSubj.total = newTotal;
            targetSubj.target = Math.min(100, Math.max(1, newTarget));
            saveState();
            renderAll();
            showToast(`Updated ${targetSubj.name}`);
        }

        const modal = document.getElementById('editCountsModal');
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    });

    // Calendar Month Navigation Arrows
    document.getElementById('prevMonthBtn').addEventListener('click', () => {
        calMonth -= 1;
        if (calMonth < 0) {
            calMonth = 11;
            calYear -= 1;
        }
        renderCalendar();
    });

    document.getElementById('nextMonthBtn').addEventListener('click', () => {
        calMonth += 1;
        if (calMonth > 11) {
            calMonth = 0;
            calYear += 1;
        }
        renderCalendar();
    });

    document.getElementById('todayBtn').addEventListener('click', () => {
        const today = new Date();
        calYear = today.getFullYear();
        calMonth = today.getMonth();
        selectedDateKey = toDateKey(today);
        renderAll();
    });

    // Calendar Date Action Buttons: Present, Absent, Holiday, Clear Entry
    document.getElementById('markPresentBtn').addEventListener('click', () => setDateStatus('present'));
    document.getElementById('markAbsentBtn').addEventListener('click', () => setDateStatus('absent'));
    document.getElementById('markHolidayBtn').addEventListener('click', () => setDateStatus('holiday'));
    document.getElementById('clearEntryBtn').addEventListener('click', () => setDateStatus(null));
}

// Determine which subject(s) are affected when marking a calendar date or editing
function getActiveSubjectsList() {
    if (selectedFilter === 'all') return subjects;
    if (selectedFilter === 'theory') return subjects.filter(s => s.type === 'theory');
    if (selectedFilter === 'practical') return subjects.filter(s => s.type === 'practical');
    return subjects.filter(s => s.id === selectedFilter);
}

function getTargetSubjectForAction() {
    const list = getActiveSubjectsList();
    return list.length > 0 ? list[0] : null;
}

// Open Edit Modal for the currently selected subject
function openEditCountsModal() {
    if (subjects.length === 0) {
        showToast('Please add a subject first');
        return;
    }

    // If 'all' / 'theory' / 'practical' is selected, pick the first matching subject and switch to it so user knows which subject they are editing
    let subj = subjects.find(s => s.id === selectedFilter);
    if (!subj) {
        subj = getTargetSubjectForAction();
        if (subj) {
            selectedFilter = subj.id;
            renderSubjectDropdown();
        }
    }
    if (!subj) return;

    document.getElementById('editModalSubjectLabel').textContent = `Editing: ${subj.name} (${subj.type.toUpperCase()})`;
    document.getElementById('editAttendedInput').value = subj.attended;
    document.getElementById('editTotalInput').value = subj.total;
    document.getElementById('editTargetInput').value = subj.target;
    document.getElementById('editFormError').classList.add('hidden');

    const modal = document.getElementById('editCountsModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

// Mark Present / Absent / Holiday / Clear Entry for selectedDateKey
function setDateStatus(newStatus) {
    const activeList = getActiveSubjectsList();
    if (activeList.length === 0) {
        showToast('Add a subject first to mark attendance');
        return;
    }

    if (!dateLogs[selectedDateKey]) {
        dateLogs[selectedDateKey] = {};
    }

    activeList.forEach(subj => {
        const prevStatus = dateLogs[selectedDateKey][subj.id] || null;
        if (prevStatus === newStatus) return;

        // Revert previous status effect on subject totals
        if (prevStatus === 'present') {
            if (subj.attended > 0) subj.attended -= 1;
            if (subj.total > 0) subj.total -= 1;
        } else if (prevStatus === 'absent') {
            if (subj.total > 0) subj.total -= 1;
        }

        // Apply new status effect
        if (newStatus === 'present') {
            subj.attended += 1;
            subj.total += 1;
            dateLogs[selectedDateKey][subj.id] = 'present';
        } else if (newStatus === 'absent') {
            subj.total += 1;
            dateLogs[selectedDateKey][subj.id] = 'absent';
        } else if (newStatus === 'holiday') {
            dateLogs[selectedDateKey][subj.id] = 'holiday';
        } else {
            // Clear entry
            delete dateLogs[selectedDateKey][subj.id];
        }
    });

    if (Object.keys(dateLogs[selectedDateKey]).length === 0) {
        delete dateLogs[selectedDateKey];
    }

    saveState();
    renderAll();

    if (newStatus === 'present') showToast('Marked Present');
    else if (newStatus === 'absent') showToast('Marked Absent');
    else if (newStatus === 'holiday') showToast('Marked Holiday');
    else showToast('Entry Cleared');
}

// Master Render Function
function renderAll() {
    renderSubjectDropdown();
    renderTopTwoBoxes();
    renderCalendar();
    renderAnalytics();
}

// 1. Render Subject Filter Dropdown
function renderSubjectDropdown() {
    const select = document.getElementById('subjectSelector');
    const deleteBtn = document.getElementById('deleteSubjectBtn');

    let optionsHTML = `
        <option value="all">All Subjects (Theory + Practical)</option>
        <option value="theory">All Theory Subjects</option>
        <option value="practical">All Practical Labs</option>
    `;

    if (subjects.length > 0) {
        optionsHTML += `<optgroup label="Individual Subjects">`;
        subjects.forEach(s => {
            const label = s.type === 'theory' ? 'Theory' : 'Practical';
            optionsHTML += `<option value="${s.id}">${escapeHTML(s.name)} (${label})</option>`;
        });
        optionsHTML += `</optgroup>`;
    }

    select.innerHTML = optionsHTML;
    select.value = selectedFilter;

    // Show delete icon only when a specific subject is selected
    const isSpecificSubject = subjects.some(s => s.id === selectedFilter);
    deleteBtn.classList.toggle('hidden', !isSpecificSubject);
}

// 2. Render Top Two Boxes (Box 1: Total Attendance | Box 2: Bunk Status)
function renderTopTwoBoxes() {
    const activeList = getActiveSubjectsList();
    const attended = activeList.reduce((sum, s) => sum + s.attended, 0);
    const total = activeList.reduce((sum, s) => sum + s.total, 0);
    const pct = total > 0 ? (attended / total) * 100 : 0;
    const pctFormatted = total > 0 ? `${pct.toFixed(1)}%` : '0%';

    // Box 1: % and 0/0 Classes
    document.getElementById('totalPercentageText').textContent = pctFormatted;
    document.getElementById('totalClassesRatioText').textContent = `${attended} / ${total} Classes`;

    // Theory & Practical Mini Stats inside Box 1
    const theoryList = subjects.filter(s => s.type === 'theory');
    const tAtt = theoryList.reduce((sum, s) => sum + s.attended, 0);
    const tTot = theoryList.reduce((sum, s) => sum + s.total, 0);
    const tPct = tTot > 0 ? Math.round((tAtt / tTot) * 100) : 0;
    document.getElementById('theoryMiniStats').textContent = `${tPct}% (${tAtt}/${tTot})`;

    const pracList = subjects.filter(s => s.type === 'practical');
    const pAtt = pracList.reduce((sum, s) => sum + s.attended, 0);
    const pTot = pracList.reduce((sum, s) => sum + s.total, 0);
    const pPct = pTot > 0 ? Math.round((pAtt / pTot) * 100) : 0;
    document.getElementById('practicalMiniStats').textContent = `${pPct}% (${pAtt}/${pTot})`;

    // Box 2: Bunk Status Calculation
    const targetPct = activeList.length === 1 ? activeList[0].target : 75;
    const targetRatio = targetPct / 100;
    const bunkBadge = document.getElementById('bunkBadge');
    const bunkHeadline = document.getElementById('bunkHeadlineText');
    const bunkSub = document.getElementById('bunkSubText');
    document.getElementById('targetGoalLabel').textContent = `${targetPct}% Minimum`;

    if (total === 0) {
        bunkBadge.textContent = 'No Data';
        bunkBadge.className = 'px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
        bunkHeadline.textContent = '0 Classes Held';
        bunkHeadline.className = 'text-xl font-extrabold text-slate-900 dark:text-white leading-snug';
        bunkSub.textContent = 'Select a date in the calendar below and mark Present or Absent.';
        return;
    }

    if (pct >= targetPct) {
        const safeBunks = Math.floor((attended / targetRatio) - total);
        bunkBadge.textContent = 'Safe Zone';
        bunkBadge.className = 'px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400';

        if (safeBunks > 0) {
            bunkHeadline.textContent = `Can Bunk ${safeBunks} ${safeBunks === 1 ? 'Class' : 'Classes'}`;
            bunkHeadline.className = 'text-xl font-extrabold text-emerald-600 dark:text-emerald-400 leading-snug';
            bunkSub.textContent = `Your attendance will stay above ${targetPct}% even if you miss the next ${safeBunks} ${safeBunks === 1 ? 'class' : 'classes'}.`;
        } else {
            bunkHeadline.textContent = '0 Safe Bunks Left';
            bunkHeadline.className = 'text-xl font-extrabold text-amber-600 dark:text-amber-400 leading-snug';
            bunkSub.textContent = `You are right on the ${targetPct}% border. Attend the next class to stay safe!`;
        }
    } else {
        const needed = targetRatio >= 1 ? 0 : Math.ceil((targetRatio * total - attended) / (1 - targetRatio));
        bunkBadge.textContent = 'Shortage Alert';
        bunkBadge.className = 'px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-400';
        bunkHeadline.textContent = `Attend Next ${needed} ${needed === 1 ? 'Class' : 'Classes'}`;
        bunkHeadline.className = 'text-xl font-extrabold text-rose-600 dark:text-rose-400 leading-snug';
        bunkSub.textContent = `You cannot bunk right now. Attend ${needed} consecutive ${needed === 1 ? 'class' : 'classes'} to reach ${targetPct}%.`;
    }
}

// 3. Render Calendar & Selected Date Heading
function renderCalendar() {
    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    document.getElementById('calendarMonthTitle').textContent = `${monthNames[calMonth]} ${calYear}`;

    const firstWeekday = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const todayKey = toDateKey(new Date());
    const activeList = getActiveSubjectsList();

    const grid = document.getElementById('calendarGrid');
    let html = '';

    for (let i = 0; i < firstWeekday; i++) {
        html += `<div class="h-12 sm:h-14 rounded-xl bg-slate-50/60 dark:bg-slate-800/20"></div>`;
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const dKey = toDateKey(new Date(calYear, calMonth, day));
        const dayRecord = dateLogs[dKey] || {};

        let pCount = 0;
        let aCount = 0;
        let hCount = 0;

        activeList.forEach(subj => {
            const st = dayRecord[subj.id];
            if (st === 'present') pCount++;
            else if (st === 'absent') aCount++;
            else if (st === 'holiday') hCount++;
        });

        let bgClass = 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border-slate-200/70 dark:border-slate-700/60';
        let dotHTML = '';

        if (pCount > 0 && aCount === 0) {
            bgClass = 'bg-emerald-100 dark:bg-emerald-950/90 text-emerald-900 dark:text-emerald-200 border-emerald-400 dark:border-emerald-700';
            dotHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400"></span>`;
        } else if (aCount > 0 && pCount === 0) {
            bgClass = 'bg-rose-100 dark:bg-rose-950/90 text-rose-900 dark:text-rose-200 border-rose-400 dark:border-rose-700';
            dotHTML = `<span class="w-1.5 h-1.5 rounded-full bg-rose-600 dark:bg-rose-400"></span>`;
        } else if (pCount > 0 && aCount > 0) {
            bgClass = 'bg-amber-100 dark:bg-amber-950/90 text-amber-900 dark:text-amber-200 border-amber-400 dark:border-amber-700';
            dotHTML = `<span class="flex gap-0.5"><span class="w-1.5 h-1.5 rounded-full bg-emerald-600"></span><span class="w-1.5 h-1.5 rounded-full bg-rose-600"></span></span>`;
        } else if (hCount > 0) {
            bgClass = 'bg-sky-100 dark:bg-sky-950/90 text-sky-900 dark:text-sky-200 border-sky-400 dark:border-sky-700';
            dotHTML = `<span class="w-1.5 h-1.5 rounded-full bg-sky-600 dark:bg-sky-400"></span>`;
        }

        const isSelected = dKey === selectedDateKey;
        const ringClass = isSelected ? 'ring-2 ring-indigo-600 dark:ring-indigo-400 ring-offset-1 dark:ring-offset-slate-900' : '';
        const todayTag = dKey === todayKey ? `<span class="text-[8px] font-extrabold uppercase text-indigo-600 dark:text-indigo-400 leading-none">Today</span>` : '';

        html += `
            <button data-date="${dKey}" class="cal-day-btn h-12 sm:h-14 rounded-xl border ${bgClass} ${ringClass} p-1.5 flex flex-col items-center justify-between">
                <span class="text-xs sm:text-sm font-bold leading-none">${day}</span>
                <div class="flex flex-col items-center gap-0.5">
                    ${todayTag}
                    ${dotHTML}
                </div>
            </button>
        `;
    }

    grid.innerHTML = html;

    // Attach click listener to each date cell
    grid.querySelectorAll('.cal-day-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            selectedDateKey = btn.getAttribute('data-date');
            renderCalendar();
        });
    });

    // Update "Mark status for date - month - year" heading below calendar
    document.getElementById('markStatusHeading').textContent = `Mark status for ${formatReadableDate(selectedDateKey)}`;

    const scopeText = selectedFilter === 'all'
        ? 'All Subjects (Theory + Practical)'
        : selectedFilter === 'theory'
            ? 'All Theory Subjects'
            : selectedFilter === 'practical'
                ? 'All Practical Labs'
                : (subjects.find(s => s.id === selectedFilter)?.name || 'Selected Subject');

    document.getElementById('selectedSubjectSubtitle').textContent = `Selected: ${scopeText}`;
}

// 4. Render Bottom Analytics (Distribution + Last 7 Days Date Chart)
function renderAnalytics() {
    const activeList = getActiveSubjectsList();
    const totalPresent = activeList.reduce((sum, s) => sum + s.attended, 0);
    const totalHeld = activeList.reduce((sum, s) => sum + s.total, 0);
    const totalAbsent = Math.max(0, totalHeld - totalPresent);

    // Count holidays logged in calendar for active subjects
    let holidayCount = 0;
    Object.values(dateLogs).forEach(dayMap => {
        activeList.forEach(subj => {
            if (dayMap[subj.id] === 'holiday') holidayCount++;
        });
    });

    document.getElementById('distPresentCount').textContent = totalPresent;
    document.getElementById('distAbsentCount').textContent = totalAbsent;
    document.getElementById('distHolidayCount').textContent = holidayCount;

    const pPct = totalHeld > 0 ? Math.round((totalPresent / totalHeld) * 100) : 0;
    const aPct = totalHeld > 0 ? 100 - pPct : 0;

    document.getElementById('distPresentBar').style.width = `${pPct}%`;
    document.getElementById('distAbsentBar').style.width = `${aPct}%`;
    document.getElementById('distPresentPctLabel').textContent = `Present: ${pPct}%`;
    document.getElementById('distAbsentPctLabel').textContent = `Absent: ${aPct}%`;

    const scopeLabel = selectedFilter === 'all'
        ? 'All Subjects'
        : selectedFilter === 'theory'
            ? 'Theory Only'
            : selectedFilter === 'practical'
                ? 'Practical Only'
                : (subjects.find(s => s.id === selectedFilter)?.name || 'Subject');
    document.getElementById('analyticsScopeBadge').textContent = scopeLabel;

    // Render Last 7 Days Date Chart
    const chartContainer = document.getElementById('last7DaysChart');
    const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    let barsHTML = '';

    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = toDateKey(d);
        const dayLabel = `${d.getDate()} ${shortMonths[d.getMonth()]}`;
        const dayMap = dateLogs[key] || {};

        let p = 0;
        let a = 0;
        let h = 0;
        activeList.forEach(subj => {
            if (dayMap[subj.id] === 'present') p++;
            else if (dayMap[subj.id] === 'absent') a++;
            else if (dayMap[subj.id] === 'holiday') h++;
        });

        let barColor = 'bg-slate-200 dark:bg-slate-800';
        let barHeight = '20%';
        let statusText = '-';

        if (p > 0 && a === 0) {
            barColor = 'bg-emerald-500';
            barHeight = '90%';
            statusText = 'P';
        } else if (a > 0 && p === 0) {
            barColor = 'bg-rose-500';
            barHeight = '65%';
            statusText = 'A';
        } else if (p > 0 && a > 0) {
            barColor = 'bg-amber-500';
            barHeight = '80%';
            statusText = 'P/A';
        } else if (h > 0) {
            barColor = 'bg-sky-500';
            barHeight = '50%';
            statusText = 'H';
        }

        barsHTML += `
            <div class="flex flex-col items-center justify-end h-full gap-1.5">
                <span class="text-[11px] font-bold text-slate-600 dark:text-slate-300">${statusText}</span>
                <div class="w-full max-w-[34px] flex-1 bg-slate-100 dark:bg-slate-800/60 rounded-xl flex items-end p-1">
                    <div class="w-full ${barColor} rounded-lg transition-all duration-300" style="height: ${barHeight}"></div>
                </div>
                <span class="text-[10px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">${dayLabel}</span>
            </div>
        `;
    }

    chartContainer.innerHTML = barsHTML;
}

// Toast Notification Helper
function showToast(msg) {
    const toast = document.getElementById('toast');
    document.getElementById('toastMessage').textContent = msg;
    toast.classList.remove('translate-y-20', 'opacity-0');
    toast.classList.add('translate-y-0', 'opacity-100');

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.add('translate-y-20', 'opacity-0');
        toast.classList.remove('translate-y-0', 'opacity-100');
    }, 2000);
}

// HTML Escape Utility
function escapeHTML(str) {
    return str.replace(/[&<>"']/g, ch => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[ch]));
}