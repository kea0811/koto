import { redirect } from 'next/navigation';

export default function Home() {
  // Check if environment variables are configured
  const isConfigured = 
    process.env.NEXT_PUBLIC_SUPABASE_URL && 
    process.env.NEXT_PUBLIC_SUPABASE_URL !== 'your_supabase_project_url' &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY && 
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY !== 'your_supabase_anon_key';

  if (!isConfigured) {
    redirect('/setup');
  }
  
  redirect('/projects');
}
