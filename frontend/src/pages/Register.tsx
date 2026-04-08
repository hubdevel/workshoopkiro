import React, { useState, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate, Link } from 'react-router-dom';

const Register: React.FC = () => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [formError, setFormError] = useState('');

  const { register, loading } = useAuth();
  const { t, language, toggleLanguage } = useLanguage();
  const navigate = useNavigate();

  const pwCriteria = useMemo(() => ({
    minLength: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    digit: /\d/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  }), [password]);

  const allCriteriaMet = Object.values(pwCriteria).every(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!username || !email || !password || !confirmPassword || !displayName) {
      setFormError(t('register.fillAll'));
      return;
    }

    if (password !== confirmPassword) {
      setFormError(t('register.passwordNoMatch'));
      return;
    }

    if (password.length < 8) {
      setFormError(t('register.passwordTooShort'));
      return;
    }

    try {
      await register(username, email, password, displayName);
      navigate('/');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t('general.errorFallback'));
    }
  };

  return (
    <div className="register-container">
      <div className="auth-language-toggle">
        <button
          className="language-toggle"
          onClick={toggleLanguage}
          aria-label={`Switch to ${language === 'en' ? 'French' : 'English'}`}
        >
          {language === 'en' ? 'FR' : 'EN'}
        </button>
      </div>
      <h2>{t('register.title')}</h2>
      <form onSubmit={handleSubmit}>
        {formError && (
          <div className="error-message" role="alert">
            {formError}
          </div>
        )}

        <div className="form-group">
          <label htmlFor="username">{t('register.username')}</label>
          <input
            type="text"
            id="username"
            value={username}
            onChange={(e) => { setUsername(e.target.value); setFormError(''); }}
            disabled={loading}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="email">{t('register.email')}</label>
          <input
            type="email"
            id="email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setFormError(''); }}
            disabled={loading}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="displayName">{t('register.displayName')}</label>
          <input
            type="text"
            id="displayName"
            value={displayName}
            onChange={(e) => { setDisplayName(e.target.value); setFormError(''); }}
            disabled={loading}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">{t('register.password')}</label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setFormError(''); }}
            disabled={loading}
            required
          />
          {password.length > 0 && (
            <ul className="pw-criteria" aria-label="Password requirements">
              {([
                ['minLength', t('register.pwMinLength')],
                ['uppercase', t('register.pwUppercase')],
                ['lowercase', t('register.pwLowercase')],
                ['digit', t('register.pwDigit')],
                ['special', t('register.pwSpecial')],
              ] as const).map(([key, label]) => (
                <li key={key} className={pwCriteria[key] ? 'met' : ''}>
                  <span aria-hidden="true">{pwCriteria[key] ? '✓' : '○'}</span> {label}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="confirmPassword">{t('register.confirmPassword')}</label>
          <input
            type="password"
            id="confirmPassword"
            value={confirmPassword}
            onChange={(e) => { setConfirmPassword(e.target.value); setFormError(''); }}
            disabled={loading}
            required
          />
        </div>

        <button type="submit" disabled={loading || !allCriteriaMet}>
          {loading ? t('register.creating') : t('register.submit')}
        </button>
      </form>

      <p>
        {t('register.hasAccount')} <Link to="/login">{t('register.login')}</Link>
      </p>
    </div>
  );
};

export default Register;
