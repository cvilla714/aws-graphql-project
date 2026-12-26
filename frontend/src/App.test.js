import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

beforeEach(() => {
  localStorage.clear();
  window.history.pushState({}, '', '/');
});

test('allows registering only with a password that meets the requirements', async () => {
  render(<App />);
  userEvent.click(screen.getByRole('link', { name: 'Register here' }));
  const button = await screen.findByRole('button', { name: 'Register' });
  userEvent.type(screen.getByLabelText('Password'), 'weak');
  expect(button).toBeDisabled();
  userEvent.type(screen.getByLabelText('Password'), 'Er-Str0ng!');
  expect(button).toBeEnabled();
});

test('sends visitors who are not signed in to the login page', async () => {
  window.history.pushState({}, '', '/dashboard');
  render(<App />);
  expect(await screen.findByRole('heading', { name: 'Login' })).toBeInTheDocument();
});

test('shows an error when the server cannot be reached', async () => {
  global.fetch = jest.fn(() => Promise.reject(new Error('offline')));
  render(<App />);
  userEvent.type(screen.getByLabelText('Username'), 'ada');
  userEvent.type(screen.getByLabelText('Password'), 'Str0ng!password');
  userEvent.click(screen.getByRole('button', { name: 'Login' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('could not be reached');
});
