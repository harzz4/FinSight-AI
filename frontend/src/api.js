import axios from "axios";

const apiUrl = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

const API = axios.create({
  baseURL: apiUrl,
  headers: {
    "Content-Type": "application/json",
  },
});

export const getTransactions = async () => {
  const response = await API.get("/transactions/");
  return response.data;
};

export const getSummary = async () => {
  const response = await API.get("/transactions/summary");
  return response.data;
};

export const createTransaction = async (data) => {
  const response = await API.post("/transactions/", data);
  return response.data;
};

export const deleteTransaction = async (id) => {
  const response = await API.delete(`/transactions/${id}`);
  return response.data;
};
export const getMLInsights = async (monthlyBudget) => {
  const response = await API.get('/analytics/ml-insights', {
    params: { monthly_budget: monthlyBudget },
  });
  return response.data;
};

export const suggestCategory = async (data) => {
  const response = await API.post('/analytics/suggest-category', data);
  return response.data;
};
export default API;
