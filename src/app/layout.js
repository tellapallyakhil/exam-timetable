import './globals.css';

export const metadata = {
  title: 'EXCLUSIVE FOR HARSHITHA',
  description: 'Personal Exam Tracker for Harshitha',
  icons: {
    icon: '/icon.svg',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
