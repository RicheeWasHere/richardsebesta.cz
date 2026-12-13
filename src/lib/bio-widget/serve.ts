import { NextResponse } from 'next/server';
import { widgetImageHeaders } from './headers';
import { takeEncoded } from './pool';

export async function serveBioWidget(format: 'webp' | 'gif'): Promise<NextResponse> {
  const body = await takeEncoded(format);
  const contentType = format === 'webp' ? 'image/webp' : 'image/gif';
  return new NextResponse(new Uint8Array(body), {
    status: 200,
    headers: widgetImageHeaders(contentType),
  });
}
