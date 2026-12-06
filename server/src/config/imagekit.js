import ImageKit from '@imagekit/nodejs';

export function createImageKitClient(environment = process.env) {
  const privateKey = environment.IMAGEKIT_PRIVATE_KEY?.trim();
  return privateKey ? new ImageKit({ privateKey }) : null;
}
