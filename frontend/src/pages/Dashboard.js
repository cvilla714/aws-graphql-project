import React, { useRef, useState } from 'react';
import { gql, useApolloClient, useMutation, useQuery } from '@apollo/client';
import { Navigate, useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import { errorMessage } from '../graphql/client';

const MAX_IMAGE_MB = 3;

const MY_IMAGES = gql`
  query MyImages {
    myImages {
      id
      url
    }
  }
`;

const UPLOAD_IMAGE = gql`
  mutation UploadImage($file: String!) {
    uploadImage(file: $file) {
      message
    }
  }
`;

// Reads the username from the token, or returns null when the token is missing or has expired
const signedInUser = () => {
  try {
    const { username, exp } = jwtDecode(localStorage.getItem('token'));
    return exp * 1000 > Date.now() ? username : null;
  } catch (error) {
    return null;
  }
};

const Dashboard = () => {
  const fileInput = useRef(null);
  const [preview, setPreview] = useState(null); // The chosen image as a data URL
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const client = useApolloClient();
  const navigate = useNavigate();
  const username = signedInUser();

  const { data, error: imagesError } = useQuery(MY_IMAGES, {
    skip: !username,
    fetchPolicy: 'cache-and-network', // Image links expire, so ask for new ones
  });
  const [uploadImage, { loading }] = useMutation(UPLOAD_IMAGE, { refetchQueries: [MY_IMAGES] });

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    setPreview(null);
    setMessage('');
    setError('');
    if (!file) return;
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      setError(`Please choose an image smaller than ${MAX_IMAGE_MB} MB.`);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleImageUpload = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const response = await uploadImage({ variables: { file: preview.split(',')[1] } });
      setMessage(response.data.uploadImage.message);
      setPreview(null);
      fileInput.current.value = '';
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const handleSignOut = () => {
    localStorage.removeItem('token');
    client.clearStore();
    navigate('/login');
  };

  if (!username) return <Navigate to="/login" replace />;

  const images = data?.myImages || [];

  return (
    <div className="dashboard-container">
      <h1>Welcome to your Dashboard, {username}!</h1>
      <p>This is your personalized space. Only you can see your images.</p>

      <div className="upload-form">
        <h3>Upload an Image</h3>
        <form onSubmit={handleImageUpload}>
          <input
            ref={fileInput}
            type="file"
            aria-label="Image"
            accept="image/jpeg,image/png,image/gif,image/webp"
            onChange={handleImageChange}
          />
          {preview && <img src={preview} alt="Preview" className="preview" />}
          <button type="submit" disabled={!preview || loading}>
            {loading ? 'Uploading...' : 'Upload Image'}
          </button>
        </form>
        {error && <p className="error" role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}

        <h3>Your images</h3>
        {imagesError && <p className="error" role="alert">{errorMessage(imagesError)}</p>}
        {!imagesError && images.length === 0 && <p>You have not uploaded any images yet.</p>}
        <div className="gallery">
          {images.map(({ id, url }) => (
            <a key={id} href={url} target="_blank" rel="noopener noreferrer">
              <img src={url} alt={`Upload ${id}`} />
            </a>
          ))}
        </div>
      </div>

      <button onClick={handleSignOut} className="signout-button">
        Sign Out
      </button>
    </div>
  );
};

export default Dashboard;
