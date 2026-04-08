import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { postsApi } from '../services/api';

const MAX_CONTENT_LENGTH = 280;

const CreatePost: React.FC = () => {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { token } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const handleCancel = useCallback(() => {
    if (!content.trim() || window.confirm(t('confirm.discardDraft'))) {
      navigate('/');
    }
  }, [content, t, navigate]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) {
        handleCancel();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleCancel, loading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!content.trim()) {
      setError(t('createPost.empty'));
      return;
    }

    if (content.length > MAX_CONTENT_LENGTH) {
      setError(`${t('createPost.tooLong')} ${MAX_CONTENT_LENGTH} ${t('createPost.characters')}`);
      return;
    }

    if (!token) {
      setError(t('createPost.notLoggedIn'));
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await postsApi.createPost(content, token);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('general.errorFallback'));
      console.error('Error creating post:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-post">
      <h2>{t('createPost.title')}</h2>

      <form onSubmit={handleSubmit}>
        {error && <div className="error-message">{error}</div>}

        <div className="form-group">
          <label htmlFor="content">{t('createPost.label')}</label>
          <textarea
            id="content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={5}
            maxLength={MAX_CONTENT_LENGTH}
            disabled={loading}
            required
          />
          <div className="character-count">
            {content.length}/{MAX_CONTENT_LENGTH}
          </div>
        </div>

        <div className="form-actions">
          <button
            type="button"
            onClick={handleCancel}
            disabled={loading}
          >
            {t('createPost.cancel')}
          </button>
          <button type="submit" disabled={loading || !content.trim()}>
            {loading ? t('createPost.posting') : t('createPost.submit')}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreatePost;
