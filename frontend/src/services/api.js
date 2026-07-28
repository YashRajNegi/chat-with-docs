import axios from 'axios';

const BASE_URL = 'http://localhost:5000';

const api = axios.create({
  baseURL: BASE_URL,
});

export async function getIndexedDocuments() {
  const response = await api.get('/api/upload');
  return response.data;
}

export async function uploadPDF(file, onProgress) {
  const formData = new FormData();
  formData.append('file', file);

  const response = await api.post('/api/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress: (progressEvent) => {
      if (onProgress && progressEvent.total) {
        const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(percentCompleted);
      }
    },
  });

  return response.data;
}

export async function streamChat(query, activeDocument, callbacks) {
  const { onSources, onToken, onDone, onError } = callbacks;

  try {
    const response = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, stream: true, fileName: activeDocument }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({ error: 'Network response was not ok' }));
      throw new Error(errData.error || `HTTP error! status: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const jsonStr = line.replace('data: ', '').trim();
          if (!jsonStr) continue;

          try {
            const data = JSON.parse(jsonStr);
            if (data.type === 'sources' && onSources) {
              onSources(data.sources);
            } else if (data.type === 'token' && onToken) {
              onToken(data.content);
            } else if (data.type === 'done' && onDone) {
              onDone();
            } else if (data.type === 'error' && onError) {
              onError(data.error);
            }
          } catch (e) {
            console.error('Error parsing SSE JSON:', e, jsonStr);
          }
        }
      }
    }
  } catch (error) {
    if (onError) onError(error.message || 'Error connecting to streaming server');
  }
}

export default api;
