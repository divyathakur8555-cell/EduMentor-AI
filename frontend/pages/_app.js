import Head from 'next/head';
import { AuthProvider } from '../components/AuthContext';
import '../styles/globals.css';

export default function App({ Component, pageProps }) {
  return (
    <AuthProvider>
      <Head>
        <title>EduMentor AI — Adaptive Educational & Study Tutor</title>
        <meta
          name="description"
          content="Real-time AI-powered educational tutor built with Next.js, Tailwind CSS, Express.js, MongoDB, and Socket.io"
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <Component {...pageProps} />
    </AuthProvider>
  );
}
