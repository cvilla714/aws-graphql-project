import { ApolloClient, InMemoryCache, createHttpLink } from '@apollo/client';
import { setContext } from '@apollo/client/link/context';

// The website and the API share one address; `npm start` forwards requests to the backend
const httpLink = createHttpLink({ uri: '/graphql' });

const authLink = setContext(() => {
  const token = localStorage.getItem('token');
  return { headers: token ? { authorization: `Bearer ${token}` } : {} };
});

const client = new ApolloClient({
  link: authLink.concat(httpLink),
  cache: new InMemoryCache(),
});

export const errorMessage = (error) =>
  error.graphQLErrors?.length
    ? error.graphQLErrors[0].message
    : 'The server could not be reached. Please try again.';

export default client;
