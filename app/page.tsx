import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export default function HomePage() {
  const token = cookies().get('auth_token');
  if (token?.value) {
    redirect('/dashboard');
  }
  redirect('/landing');
}

 