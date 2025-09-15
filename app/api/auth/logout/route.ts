import { cookies } from 'next/headers';

export async function POST() {
  try {
    cookies().set('auth_token', '', { httpOnly: true, path: '/', maxAge: 0 });
    return Response.json({ success: true });
  } catch (error) {
    console.error('Logout Error:', error);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}


