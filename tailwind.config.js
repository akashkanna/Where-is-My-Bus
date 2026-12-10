/** @type {import('tailwindcss').Config} */
export default {
  content: {
    relative: true,
    files: [
      './user-driver/index.html',
      './user-driver/src/**/*.{js,jsx,ts,tsx}',
      './admin/index.html',
      './admin/src/**/*.{js,jsx,ts,tsx}',
    ],
  },
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
