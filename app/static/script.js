const taskForm = document.getElementById("taskForm");
const tasksContainer = document.getElementById("tasks");
const taskModal = document.getElementById("taskModal");

let allTasks = [];
let currentFilter = "all";
let editingTaskId = null;

// Calendar state
let currentCalendarDate = new Date();
let selectedDate = getToday();


// ------------------------------
// DATE HELPERS
// ------------------------------

function getToday() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


function formatDate(dateString) {
    if (!dateString) return "No due date";

    const [year, month, day] = dateString.split("-");

    return `${day}/${month}/${year}`;
}


function formatLongDate(dateString) {
    const [year, month, day] = dateString.split("-");

    const date = new Date(
        Number(year),
        Number(month) - 1,
        Number(day)
    );

    return date.toLocaleDateString(undefined, {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}


function isOverdue(task) {
    return (
        task.status !== "Completed" &&
        task.due_date &&
        task.due_date < getToday()
    );
}


// ------------------------------
// LOAD TASKS
// ------------------------------

document.addEventListener("DOMContentLoaded", loadTasks);


async function loadTasks() {
    try {
        const response = await fetch("/tasks");

        if (!response.ok) {
            throw new Error("Unable to load tasks");
        }

        allTasks = await response.json();

        updateDashboard();
        renderTasks();
        renderUpcomingDeadlines();
        renderCalendar();
        renderSelectedDateTasks();

    } catch (error) {
        console.error(error);

        tasksContainer.innerHTML =
            '<p class="empty-message">Unable to load tasks.</p>';
    }
}


// ------------------------------
// DASHBOARD STATISTICS
// ------------------------------

function updateDashboard() {
    const total = allTasks.length;

    const completed = allTasks.filter(
        task => task.status === "Completed"
    ).length;

    const pending = allTasks.filter(
        task => task.status !== "Completed"
    ).length;

    const overdue = allTasks.filter(
        task => isOverdue(task)
    ).length;

    document.getElementById("totalTasks").textContent = total;
    document.getElementById("pendingTasks").textContent = pending;
    document.getElementById("completedTasks").textContent = completed;
    document.getElementById("overdueTasks").textContent = overdue;
}


// ------------------------------
// RENDER TASKS
// ------------------------------

function renderTasks() {
    const searchTerm = document
        .getElementById("searchTasks")
        .value.toLowerCase();

    const priority = document.getElementById("priorityFilter").value;
    const status = document.getElementById("statusFilter").value;

    let filteredTasks = allTasks.filter(task => {

        const matchesSearch =
            task.title.toLowerCase().includes(searchTerm) ||
            (task.description || "").toLowerCase().includes(searchTerm);

        const matchesPriority =
            priority === "all" || task.priority === priority;

        const matchesStatus =
            status === "all" || task.status === status;

        const matchesNavigation =
            currentFilter === "all" ||
            task.status === currentFilter;

        return (
            matchesSearch &&
            matchesPriority &&
            matchesStatus &&
            matchesNavigation
        );
    });

    tasksContainer.innerHTML = "";

    if (filteredTasks.length === 0) {
        tasksContainer.innerHTML =
            '<p class="empty-message">No matching tasks found.</p>';
        return;
    }

    filteredTasks.sort((a, b) => {
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;

        return a.due_date.localeCompare(b.due_date);
    });

    filteredTasks.forEach(task => {
        const card = document.createElement("div");
        card.className = "task-card";

        const info = document.createElement("div");
        info.className = "task-info";

        const title = document.createElement("h3");
        title.textContent = task.title;

        const description = document.createElement("p");
        description.textContent =
            task.description || "No description provided.";

        const meta = document.createElement("div");
        meta.className = "task-meta";

        const priorityBadge = document.createElement("span");
        priorityBadge.className =
            `task-badge priority-${task.priority.toLowerCase()}`;
        priorityBadge.textContent = `${task.priority} Priority`;

        const statusBadge = document.createElement("span");
        statusBadge.className =
            `task-badge status-${isOverdue(task) ? "overdue" : task.status.toLowerCase()}`;
        statusBadge.textContent =
            isOverdue(task) ? "Overdue" : task.status;

        const dueDate = document.createElement("span");
        dueDate.className = "task-badge";
        dueDate.textContent = `Due: ${formatDate(task.due_date)}`;

        meta.append(priorityBadge, statusBadge, dueDate);

        info.append(title, description, meta);

        const actions = document.createElement("div");
        actions.className = "task-actions";

        if (task.status !== "Completed") {
            const completeButton = document.createElement("button");
            completeButton.className = "complete-button";
            completeButton.textContent = "Complete";

            completeButton.addEventListener("click", () => {
                updateTaskStatus(task, "Completed");
            });

            actions.appendChild(completeButton);
        }

        const editButton = document.createElement("button");
        editButton.className = "edit-button";
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => openEditModal(task));

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-button";
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => deleteTask(task.id));

        actions.append(editButton, deleteButton);

        card.append(info, actions);
        tasksContainer.appendChild(card);
    });
}


// ------------------------------
// UPCOMING DEADLINES
// ------------------------------

function renderUpcomingDeadlines() {
    const container = document.getElementById("upcomingTasks");

    const today = getToday();

    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 7);

    const endDate =
        `${futureDate.getFullYear()}-${String(futureDate.getMonth() + 1).padStart(2, "0")}-${String(futureDate.getDate()).padStart(2, "0")}`;

    const deadlineTasks = allTasks
        .filter(task =>
            task.status !== "Completed" &&
            task.due_date &&
            task.due_date <= endDate
        )
        .sort((a, b) => a.due_date.localeCompare(b.due_date))
        .slice(0, 5);

    container.innerHTML = "";

    if (deadlineTasks.length === 0) {
        container.innerHTML =
            '<p class="empty-message">No upcoming deadlines in the next 7 days.</p>';
        return;
    }

    deadlineTasks.forEach(task => {
        const item = document.createElement("div");

        const overdue = task.due_date < today;

        item.className = `upcoming-item ${overdue ? "overdue" : ""}`;

        const info = document.createElement("div");

        const title = document.createElement("strong");
        title.textContent = task.title;

        const description = document.createElement("p");
        description.textContent = `${task.priority} Priority`;

        info.append(title, description);

        const deadline = document.createElement("span");
        deadline.className =
            `deadline-label ${overdue ? "overdue" : ""}`;

        if (overdue) {
            deadline.textContent = `Overdue · ${formatDate(task.due_date)}`;
        } else if (task.due_date === today) {
            deadline.textContent = "Due Today";
        } else {
            deadline.textContent = formatDate(task.due_date);
        }

        item.append(info, deadline);
        container.appendChild(item);
    });
}


// ------------------------------
// CALENDAR
// ------------------------------

function renderCalendar() {
    const monthHeading = document.getElementById("calendarMonth");
    const calendarDays = document.getElementById("calendarDays");

    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();

    monthHeading.textContent = currentCalendarDate.toLocaleDateString(
        undefined,
        {
            month: "long",
            year: "numeric"
        }
    );

    calendarDays.innerHTML = "";

    // First day of the displayed month
    const firstDay = new Date(year, month, 1);

    // Monday = 0, Tuesday = 1, ..., Sunday = 6
    const startingDay = (firstDay.getDay() + 6) % 7;

    // Number of days in the displayed month
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Previous month's days needed to fill the first week
    const previousMonthDays = new Date(year, month, 0).getDate();

    // Display 6 complete weeks
    for (let i = 0; i < 42; i++) {

        let date;
        let dayNumber;
        let isCurrentMonth = true;

        if (i < startingDay) {
            dayNumber = previousMonthDays - startingDay + i + 1;

            date = new Date(
                year,
                month - 1,
                dayNumber
            );

            isCurrentMonth = false;

        } else if (i >= startingDay + daysInMonth) {
            dayNumber = i - startingDay - daysInMonth + 1;

            date = new Date(
                year,
                month + 1,
                dayNumber
            );

            isCurrentMonth = false;

        } else {
            dayNumber = i - startingDay + 1;

            date = new Date(
                year,
                month,
                dayNumber
            );
        }

        const dateString = [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0")
        ].join("-");

        const dayTasks = allTasks.filter(
            task => task.due_date === dateString
        );

        const dayButton = document.createElement("button");
        dayButton.type = "button";
        dayButton.className = "calendar-day";

        if (!isCurrentMonth) {
            dayButton.classList.add("other-month");
        }

        if (dateString === getToday()) {
            dayButton.classList.add("today");
        }

        if (dateString === selectedDate) {
            dayButton.classList.add("selected");
        }

        const dayNumberElement = document.createElement("span");
        dayNumberElement.className = "calendar-day-number";
        dayNumberElement.textContent = dayNumber;

        dayButton.appendChild(dayNumberElement);

        if (dayTasks.length > 0) {
            const taskCount = document.createElement("span");
            taskCount.className = "calendar-task-count";
            taskCount.textContent =
                `${dayTasks.length} ${dayTasks.length === 1 ? "task" : "tasks"}`;

            dayButton.appendChild(taskCount);

            const dotsContainer = document.createElement("div");
            dotsContainer.className = "calendar-task-dots";

            dayTasks.slice(0, 6).forEach(task => {
                const dot = document.createElement("span");
                dot.className =
                    `calendar-task-dot ${task.priority.toLowerCase()}`;

                dotsContainer.appendChild(dot);
            });

            dayButton.appendChild(dotsContainer);
        }

        dayButton.addEventListener("click", () => {
            selectCalendarDate(dateString);
        });

        calendarDays.appendChild(dayButton);
    }
}


// ------------------------------
// SELECT CALENDAR DATE
// ------------------------------

function selectCalendarDate(dateString) {
    selectedDate = dateString;

    const [year, month, day] = dateString.split("-");

    currentCalendarDate = new Date(
        Number(year),
        Number(month) - 1,
        1
    );

    renderCalendar();
    renderSelectedDateTasks();
}


// ------------------------------
// DISPLAY TASKS FOR SELECTED DATE
// ------------------------------

function renderSelectedDateTasks() {
    const title = document.getElementById("selectedDateTitle");
    const description = document.getElementById("selectedDateDescription");
    const container = document.getElementById("selectedDateTasks");
    const addButton = document.getElementById("addCalendarTask");

    if (!selectedDate) {
        title.textContent = "Select a date";
        description.textContent = "Choose a date to view its tasks.";
        addButton.disabled = true;

        container.innerHTML =
            '<p class="empty-message">Select a date on the calendar.</p>';

        return;
    }

    addButton.disabled = false;

    title.textContent = formatLongDate(selectedDate);

    const selectedTasks = allTasks.filter(
        task => task.due_date === selectedDate
    );

    description.textContent =
        `${selectedTasks.length} ${selectedTasks.length === 1 ? "task" : "tasks"} scheduled`;

    container.innerHTML = "";

    if (selectedTasks.length === 0) {
        container.innerHTML =
            '<p class="empty-message">No tasks scheduled for this date.</p>';

        return;
    }

    selectedTasks.forEach(task => {
        const item = document.createElement("div");
        item.className = "selected-task";

        const info = document.createElement("div");
        info.className = "selected-task-info";

        const taskTitle = document.createElement("strong");
        taskTitle.textContent = task.title;

        const taskDescription = document.createElement("p");
        taskDescription.textContent =
            `${task.status} · ${task.description || "No description"}`;

        info.append(taskTitle, taskDescription);

        const priority = document.createElement("span");
        priority.className =
            `selected-task-priority ${task.priority.toLowerCase()}`;
        priority.textContent = `${task.priority} Priority`;

        item.append(info, priority);

        // Clicking a task opens its edit form.
        item.addEventListener("click", () => openEditModal(task));
        item.style.cursor = "pointer";

        container.appendChild(item);
    });
}


// ------------------------------
// CALENDAR NAVIGATION
// ------------------------------

document.getElementById("previousMonth").addEventListener("click", () => {
    currentCalendarDate = new Date(
        currentCalendarDate.getFullYear(),
        currentCalendarDate.getMonth() - 1,
        1
    );

    selectedDate = null;

    renderCalendar();
    renderSelectedDateTasks();
});


document.getElementById("nextMonth").addEventListener("click", () => {
    currentCalendarDate = new Date(
        currentCalendarDate.getFullYear(),
        currentCalendarDate.getMonth() + 1,
        1
    );

    selectedDate = null;

    renderCalendar();
    renderSelectedDateTasks();
});


document.getElementById("todayButton").addEventListener("click", () => {
    currentCalendarDate = new Date();
    selectedDate = getToday();

    renderCalendar();
    renderSelectedDateTasks();
});


document.getElementById("addCalendarTask").addEventListener("click", () => {
    if (selectedDate) {
        openTaskModal(selectedDate);
    }
});


// ------------------------------
// MODAL CONTROLS
// ------------------------------

function openTaskModal(dueDate = "") {
    editingTaskId = null;
    taskForm.reset();

    document.getElementById("priority").value = "Medium";
    document.getElementById("due_date").value = dueDate;

    document.querySelector(".modal-header h2").textContent = "Add New Task";

    document.querySelector(".modal-actions button[type='submit']").textContent =
        "Create Task";

    taskModal.classList.add("show");
}


function closeTaskModal() {
    taskModal.classList.remove("show");
    taskForm.reset();
    editingTaskId = null;
}


document.getElementById("openTaskForm").addEventListener("click", () => {
    openTaskModal();
});

document.getElementById("closeTaskForm").addEventListener("click", closeTaskModal);

document.getElementById("cancelTask").addEventListener("click", closeTaskModal);


// ------------------------------
// CREATE AND EDIT TASKS
// ------------------------------

taskForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const task = {
        title: document.getElementById("title").value.trim(),
        description: document.getElementById("description").value,
        priority: document.getElementById("priority").value,
        due_date: document.getElementById("due_date").value || null
    };

    const url = editingTaskId
        ? `/tasks/${editingTaskId}`
        : "/tasks";

    const method = editingTaskId ? "PUT" : "POST";

    try {
        const response = await fetch(url, {
            method: method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(task)
        });

        if (!response.ok) {
            throw new Error("Unable to save task");
        }

        closeTaskModal();
        await loadTasks();

    } catch (error) {
        console.error(error);
        alert("Unable to save task.");
    }
});


function openEditModal(task) {
    editingTaskId = task.id;

    document.getElementById("title").value = task.title;
    document.getElementById("description").value = task.description || "";
    document.getElementById("priority").value = task.priority;
    document.getElementById("due_date").value = task.due_date || "";

    document.querySelector(".modal-header h2").textContent = "Edit Task";

    document.querySelector(".modal-actions button[type='submit']").textContent =
        "Save Changes";

    taskModal.classList.add("show");
}


// ------------------------------
// UPDATE TASK STATUS
// ------------------------------

async function updateTaskStatus(task, newStatus) {
    try {
        const response = await fetch(`/tasks/${task.id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                status: newStatus
            })
        });

        if (!response.ok) {
            throw new Error("Unable to update task");
        }

        await loadTasks();

    } catch (error) {
        console.error(error);
        alert("Unable to update task status.");
    }
}


// ------------------------------
// DELETE TASK
// ------------------------------

async function deleteTask(taskId) {
    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    try {
        const response = await fetch(`/tasks/${taskId}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Unable to delete task");
        }

        await loadTasks();

    } catch (error) {
        console.error(error);
        alert("Unable to delete task.");
    }
}


// ------------------------------
// SIDEBAR PAGE NAVIGATION
// ------------------------------

const navigationLinks = document.querySelectorAll(".nav-link");

const dashboardPage = document.getElementById("dashboardPage");
const calendarPage = document.getElementById("calendarPage");

navigationLinks.forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();

        const selectedPage = link.dataset.page;

        // Update active sidebar link
        navigationLinks.forEach(navLink => {
            navLink.classList.remove("active");
        });

        link.classList.add("active");

        // Show the selected page
        dashboardPage.classList.toggle(
            "active",
            selectedPage === "dashboard"
        );

        calendarPage.classList.toggle(
            "active",
            selectedPage === "calendar"
        );
    });
});



// ------------------------------
// SEARCH AND FILTERS
// ------------------------------

document.getElementById("searchTasks").addEventListener("input", renderTasks);

document.getElementById("priorityFilter").addEventListener("change", renderTasks);

document.getElementById("statusFilter").addEventListener("change", renderTasks);

