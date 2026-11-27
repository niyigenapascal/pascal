/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#17233d',
        muted: '#778198',
        accent: '#315ce8',
        canvas: '#f6f7fb',
      },
      boxShadow: {
        panel: '0 12px 35px rgba(31, 48, 85, 0.055)',
      },
    },
  },
  plugins: [],
};
