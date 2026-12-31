import React, { useState } from 'react';
import Input from '../common/Input';
import Button from '../common/Button';
import { submissionService } from '../../services/submissionService';

const SubmissionForm = () => {
  const [formData, setFormData] = useState({
    artistName: '',
    country: '',
    instagram: '',
    email: '',
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const validate = () => {
    if (!formData.artistName.trim()) return 'Please enter your name or tagname.';
    if (!formData.country.trim()) return 'Please enter your country of residence.';
    if (!/^\S+@\S+\.\S+$/.test(formData.email)) return 'Please enter a valid email.';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError('');

    try {
      await submissionService.create({
        artistName: formData.artistName.trim(),
        country: formData.country.trim(),
        instagram: formData.instagram.trim(),
        email: formData.email.trim(),
      });

      setSuccess(true);
      setFormData({ artistName: '', country: '', instagram: '', email: '' });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="bg-gray-900 p-8 text-center">
        <h3 className="text-2xl font-black mb-4">SUBMISSION RECEIVED!</h3>
        <p className="text-gray-300 mb-6">
          We'll review your work and get back to you soon.
        </p>
        <Button onClick={() => setSuccess(false)}>
          Submit Another
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 bg-gray-900 p-8">
      {error && (
        <div className="bg-red-600/20 border border-red-600 p-4 text-red-500">
          {error}
        </div>
      )}

      <Input
        label="YOUR NAME / TAG"
        name="artistName"
        value={formData.artistName}
        onChange={handleChange}
        placeholder="What should we call you?"
        required
      />

      <Input
        label="COUNTRY OF RESIDENCE"
        name="country"
        value={formData.country}
        onChange={handleChange}
        placeholder="Where are you based?"
        required
      />

      <Input
        label="INSTAGRAM"
        name="instagram"
        value={formData.instagram}
        onChange={handleChange}
        placeholder="@yourhandle"
      />

      <Input
        label="EMAIL"
        name="email"
        type="email"
        value={formData.email}
        onChange={handleChange}
        placeholder="your@email.com"
        required
      />

      <Button
        type="submit"
        loading={loading}
        fullWidth
        size="lg"
      >
        SUBMIT YOUR WORK
      </Button>

      <p className="text-sm text-gray-500 text-center">
        We review every submission. If your work fits our vision, we'll be in touch.
      </p>
    </form>
  );
};

export default SubmissionForm;
