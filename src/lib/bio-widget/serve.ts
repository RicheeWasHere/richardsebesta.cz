import { NextResponse } from 'next/server';
import { widgetImageHeaders } from './headers';
import { kickoffSet, takeEncoded } from './pool';

kickoffSet();

export async function serveBioWidget(format: 'webp' | 'gif'): Promise<NextResponse> {
  const body = await takeEncoded(format);
  const contentType = format === 'webp' ? 'image/webp' : 'image/gif';
  // Copy so NextResponse cannot detach the pooled Buffer.
  const bytes = new Uint8Array(body);
  return new NextResponse(bytes, {
    status: 200,
    headers: widgetImageHeaders(contentType, bytes.byteLength),
  });
}
