import React, { useState } from 'react';
import { gql, useMutation } from '@apollo/client';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { errorMessage } from '../graphql/client';

const LOGIN_MUTATION = gql`
  mutation Login($username: String!, $password: String!) {
    login(username: $username, password: $password) {
      token
    }
  }
`;

const Login = () => {
  const location = useLocation();
  const [username, setUsername] = useState(location.state?.registered || '');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();
  const [login, { loading, error, client }] = useMutation(LOGIN_MUTATION);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const result = await login({ variables: { username, password } });
      localStorage.setItem('token', result.data.login.token);
      await client.clearStore(); // Forget anything loaded for another user
      navigate('/dashboard');
    } catch (err) {
      // The message is shown under the form
    }
  };

  return (
    <div className="form-container">
      <h2>Login</h2>
      {location.state?.registered && <p role="status">Your account is ready. Please log in.</p>}
      <form onSubmit={handleSubmit}>
        <input type="text" placeholder="Username" aria-label="Username" autoComplete="username" required value={username} onChange={(e) => setUsername(e.target.value)} />
        <input type="password" placeholder="Password" aria-label="Password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <button type="submit" disabled={loading}>
          {loading ? 'Loading...' : 'Login'}
        </button>
      </form>
      {error && <p className="error" role="alert">{errorMessage(error)}</p>}
      <p>
        Don't have an account? <Link to="/register">Register here</Link>
      </p>
    </div>
  );
};

export default Login;
