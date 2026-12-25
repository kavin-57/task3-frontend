import axios from 'axios';
import { Task, CreateTaskRequest, TaskExecution } from '../types/Task';

// In production (built and served behind the nginx container, or any
// deployment where the frontend and backend aren't both on localhost), the
// browser must call a relative path so nginx's /api proxy_pass (see
// nginx.conf) can route it to the backend service -- a hardcoded
// "http://localhost:8080/api" only ever works if the backend happens to also
// be reachable at localhost:8080 from the browser's own machine, which breaks
// as soon as this is deployed anywhere but a single-machine docker-compose
// setup (it's never true for the Kubernetes NodePort deployment, for
// instance). REACT_APP_API_BASE_URL lets `npm start` override this back to
// the backend's direct address for local development, since CRA's dev server
// doesn't proxy /api itself unless configured to.
const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || '/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

export const taskService = {
    getTasks: async (id?: string): Promise<Task[]> => {
        const url = id ? `/tasks?id=${id}` : '/tasks';
        const response = await api.get(url);
        return Array.isArray(response.data) ? response.data : [response.data];
    },

    saveTask: async (task: CreateTaskRequest): Promise<Task> => {
        const response = await api.put('/tasks', task);
        return response.data;
    },

    deleteTask: async (id: string): Promise<void> => {
        await api.delete(`/tasks/${id}`);
    },

    searchTasks: async (query: string): Promise<Task[]> => {
        const response = await api.get(`/tasks/search?q=${encodeURIComponent(query)}`);
        return response.data;
    },

    executeTask: async (id: string): Promise<TaskExecution> => {
        const response = await api.put(`/tasks/${id}/run`);
        return response.data;
    },
};
