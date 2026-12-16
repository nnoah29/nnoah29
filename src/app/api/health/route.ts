import { NextResponse } from 'next/server';
import firebaseConfig from '@/lib/admin/firebase-applet-config.json';

export async function GET() {
  return NextResponse.json({
    status: 'healthy',
    service: 'nnoah29-portfolio',
    github_configured: Boolean((process.env.GITHUB_USERNAME || 'nnoah29').trim()),
    github_token_configured: Boolean(process.env.GITHUB_TOKEN?.trim()),
    firebase_project_id: firebaseConfig.projectId,
    admin_configured: Boolean(process.env.ADMIN_ALLOWED_EMAILS?.trim()),
  });
}
