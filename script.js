// HABIT UP - 21 Day Habit Tracker
const TOTAL_DAYS = 21;
const $ = (id) => document.getElementById(id);
const today = () => new Date().toDateString();

function load(key) {
    try {
        const data = JSON.parse(localStorage.getItem(key));
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

function save(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
    } catch {
        showToast("Could not save on this device");
    }
}

let tasks = load("tasks");
let habits = load("habits").filter(h => h && Array.isArray(h.completedDays));
// Each challenge day stores the date it was ticked, or null
const savedDays = load("challengeDays");
let days = Array.from({ length: TOTAL_DAYS }, (_, i) => savedDays[i] || null);

let toastTimer;
function showToast(message) {
    const toast = $("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2000);
}

// Small helper to create elements safely (no innerHTML)
function el(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
}

function button(text, onClick) {
    const btn = el("button", "text-btn", text);
    btn.type = "button";
    btn.addEventListener("click", onClick);
    return btn;
}

function row(label, done, toggleText, onToggle, onDelete) {
    const item = el("div", "item", "");
    const name = el("span", done ? "completed" : "", label);
    const actions = el("span", "item-actions", "");
    actions.append(button(toggleText, onToggle), " ", button("Delete", onDelete));
    item.append(name, actions);
    return item;
}

function emptyState(text) {
    return el("div", "empty-state", text);
}

/* Tasks */
function renderTasks() {
    const list = $("taskList");
    list.replaceChildren();

    if (!tasks.length) list.append(emptyState("Add a task to get started."));

    tasks.forEach(task => {
        list.append(row(
            task.name,
            task.done,
            task.done ? "Undo" : "Done",
            () => { task.done = !task.done; save("tasks", tasks); renderTasks(); },
            () => { tasks = tasks.filter(t => t !== task); save("tasks", tasks); renderTasks(); }
        ));
    });

    $("taskCount").textContent = `${tasks.length} ${tasks.length === 1 ? "task" : "tasks"}`;
    $("completedTasks").textContent = tasks.filter(t => t.done).length;
}

/* Habits */
function renderHabits() {
    const list = $("habitList");
    list.replaceChildren();

    if (!habits.length) list.append(emptyState("Add your first habit."));

    habits.forEach(habit => {
        const done = habit.completedDays.includes(today());
        const count = Math.min(habit.completedDays.length, TOTAL_DAYS);

        list.append(row(
            `${habit.name} (${count}/${TOTAL_DAYS})`,
            done,
            done ? "Undo" : "Done today",
            () => {
                if (habit.completedDays.includes(today())) {
                    habit.completedDays = habit.completedDays.filter(d => d !== today());
                } else {
                    habit.completedDays.push(today());
                }
                save("habits", habits);
                renderHabits();
            },
            () => {
                if (!confirm("Delete this habit?")) return;
                habits = habits.filter(h => h !== habit);
                save("habits", habits);
                renderHabits();
            }
        ));
    });

    const doneToday = habits.filter(h => h.completedDays.includes(today())).length;
    $("habitCount").textContent = `${doneToday} done`;
    renderStreak();
}

/* 21 Day Challenge */
function renderChallenge() {
    const grid = $("dayGrid");
    grid.replaceChildren();

    days.forEach((date, i) => {
        const btn = el("button", date ? "completed" : "", i + 1);
        btn.type = "button";
        btn.setAttribute("aria-label", `Day ${i + 1}`);
        btn.setAttribute("aria-pressed", Boolean(date));
        btn.addEventListener("click", () => {
            days[i] = days[i] ? null : today();
            save("challengeDays", days);
            renderChallenge();
            $("dayGrid").children[i].focus();
            if (days.every(Boolean)) showToast("21-day challenge completed!");
        });
        grid.append(btn);
    });

    const count = days.filter(Boolean).length;
    const percent = Math.round((count / TOTAL_DAYS) * 100);
    $("completedDays").textContent = count;
    $("challengePercent").textContent = `${percent}%`;
    $("mainProgress").style.width = `${percent}%`;
    $("challengeProgress").style.width = `${percent}%`;
    renderStreak();
}

// Consecutive days with at least one habit or challenge tick
function renderStreak() {
    const active = new Set(days.filter(Boolean));
    habits.forEach(h => h.completedDays.forEach(d => active.add(d)));

    const date = new Date();
    if (!active.has(date.toDateString())) date.setDate(date.getDate() - 1);

    let streak = 0;
    while (active.has(date.toDateString())) {
        streak++;
        date.setDate(date.getDate() - 1);
    }
    $("streakCount").textContent = streak;
}

/* Forms */
function handleForm(formId, inputId, onAdd) {
    $(formId).addEventListener("submit", event => {
        event.preventDefault(); // stops page reload
        const input = $(inputId);
        const name = input.value.trim();
        if (!name) return showToast("Please type something");
        onAdd(name);
        input.value = "";
    });
}

handleForm("taskForm", "taskInput", name => {
    tasks.push({ name, done: false });
    save("tasks", tasks);
    renderTasks();
    showToast("Task added");
});

handleForm("habitForm", "habitInput", name => {
    habits.push({ id: Date.now(), name, completedDays: [], createdAt: today() });
    save("habits", habits);
    renderHabits();
    showToast("Habit added");
});

/* Quotes */
const quotes = [
    "You don't have to be perfect. You just have to begin.",
    "Small steps every day add up.",
    "Missed a day? Start again today.",
    "Consistency beats intensity."
];
let quoteIndex = 0;
$("newQuote").addEventListener("click", () => {
    quoteIndex = (quoteIndex + 1) % quotes.length;
    $("quoteText").textContent = quotes[quoteIndex];
});

/* Menu */
function setMenu(open) {
    $("sidebar").classList.toggle("open", open);
    $("menuToggle").setAttribute("aria-expanded", open);
}
$("menuToggle").addEventListener("click", () => {
    setMenu(!$("sidebar").classList.contains("open"));
});
document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
        document.querySelector(".nav-link.active")?.classList.remove("active");
        link.classList.add("active");
        setMenu(false);
    });
});

/* Start */
$("todayDate").textContent = new Date().toLocaleDateString("en-IN", {
    weekday: "short", day: "numeric", month: "short"
});
$("year").textContent = new Date().getFullYear();
renderTasks();
renderHabits();
renderChallenge();
