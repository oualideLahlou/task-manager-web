"use strict";

const STORAGE_KEY = "daybook.tasks.v1";

const taskForm = document.querySelector("#task-form");
const taskInput = document.querySelector("#task-input");
const taskList = document.querySelector("#task-list");
const emptyState = document.querySelector("#empty-state");
const emptyMessage = document.querySelector("#empty-message");
const activeCount = document.querySelector("#active-count");
const completedCount = document.querySelector("#completed-count");
const taskTotal = document.querySelector("#task-total");
const saveNote = document.querySelector("#save-note");
const filterButtons = document.querySelectorAll("[data-filter]");

let tasks = loadTasks();
let currentFilter = "all";

// Read saved tasks and ignore invalid or outdated entries.
function loadTasks() {
	try {
		const savedTasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

		if (!Array.isArray(savedTasks)) {
			return [];
		}

		return savedTasks.filter((task) => (
			task !== null &&
			typeof task.id === "string" &&
			typeof task.title === "string" &&
			task.title.trim().length > 0 &&
			typeof task.completed === "boolean"
		));
	} catch (error) {
		console.warn("Saved tasks could not be loaded.", error);
		return [];
	}
}

// Write the current task array to the browser's local storage.
function saveTasks() {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
		saveNote.textContent = "Saved in this browser.";
	} catch (error) {
		console.error("Tasks could not be saved.", error);
		saveNote.textContent = "Tasks could not be saved in this browser.";
	}
}

// Create one task row using text nodes so titles are never treated as HTML.
function createTaskRow(task) {
	const row = document.createElement("li");
	const checkbox = document.createElement("input");
	const title = document.createElement("span");
	const deleteButton = document.createElement("button");

	row.className = "task-row";
	row.classList.toggle("is-completed", task.completed);
	row.dataset.taskId = task.id;

	checkbox.className = "task-toggle";
	checkbox.type = "checkbox";
	checkbox.checked = task.completed;
	checkbox.setAttribute(
		"aria-label",
		`${task.completed ? "Mark as to do" : "Mark as done"}: ${task.title}`
	);

	title.className = "task-title";
	title.textContent = task.title;

	deleteButton.className = "delete-button";
	deleteButton.type = "button";
	deleteButton.textContent = "×";
	deleteButton.setAttribute("aria-label", `Delete task: ${task.title}`);
	deleteButton.title = "Delete task";

	row.append(checkbox, title, deleteButton);
	return row;
}

// Draw the visible tasks and update the counts and empty-state message.
function renderTasks() {
	const activeTasks = tasks.filter((task) => !task.completed).length;
	const doneTasks = tasks.length - activeTasks;
	const visibleTasks = tasks.filter((task) => {
		if (currentFilter === "active") return !task.completed;
		if (currentFilter === "completed") return task.completed;
		return true;
	});

	taskList.replaceChildren(...visibleTasks.map(createTaskRow));
	activeCount.textContent = String(activeTasks);
	completedCount.textContent = String(doneTasks);
	taskTotal.textContent = `${tasks.length} ${tasks.length === 1 ? "task" : "tasks"}`;
	emptyState.hidden = visibleTasks.length > 0;

	if (tasks.length === 0) {
		emptyMessage.textContent = "Your list is clear. Add a task to get started.";
	} else if (currentFilter === "active") {
		emptyMessage.textContent = "All caught up. There are no tasks to do.";
	} else if (currentFilter === "completed") {
		emptyMessage.textContent = "No completed tasks yet.";
	} else {
		emptyMessage.textContent = "No tasks match this view.";
	}
}

// Add a trimmed, non-empty title to the list.
function addTask(event) {
	event.preventDefault();
	const title = taskInput.value.trim();

	if (title.length === 0) {
		saveNote.textContent = "Enter a task title before adding it.";
		taskInput.focus();
		return;
	}

	tasks.unshift({
		id: createTaskId(),
		title,
		completed: false
	});

	currentFilter = "all";
	updateFilterButtons();
	saveTasks();
	renderTasks();
	taskForm.reset();
	taskInput.focus();
}

// Make an ID that remains unique even in browsers without randomUUID.
function createTaskId() {
	if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
		return crypto.randomUUID();
	}
	return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

// Change a task's completion state when its checkbox is used.
function toggleTask(event) {
	if (!event.target.matches(".task-toggle")) return;

	const row = event.target.closest("[data-task-id]");
	const task = tasks.find((item) => item.id === row.dataset.taskId);
	if (!task) return;

	task.completed = event.target.checked;
	saveTasks();
	renderTasks();
}

// Remove the task belonging to the delete button that was pressed.
function deleteTask(event) {
	const button = event.target.closest(".delete-button");
	if (!button) return;

	const row = button.closest("[data-task-id]");
	tasks = tasks.filter((task) => task.id !== row.dataset.taskId);
	saveTasks();
	renderTasks();
}

// Select a view and refresh the selected state of the filter controls.
function updateFilterButtons() {
	filterButtons.forEach((button) => {
		const isSelected = button.dataset.filter === currentFilter;
		button.classList.toggle("is-selected", isSelected);
		button.setAttribute("aria-pressed", String(isSelected));
	});
}

function changeFilter(event) {
	const button = event.target.closest("[data-filter]");
	if (!button) return;

	currentFilter = button.dataset.filter;
	updateFilterButtons();
	renderTasks();
}

taskForm.addEventListener("submit", addTask);
taskList.addEventListener("change", toggleTask);
taskList.addEventListener("click", deleteTask);
document.querySelector(".filters").addEventListener("click", changeFilter);

renderTasks();
