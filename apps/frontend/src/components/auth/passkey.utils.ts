// The browser's own passkey calls. The JSON helpers are newer than the DOM
// types of this TypeScript version, a browser without them throws. Closing the
// browser's window is an answer and not an error: it returns undefined
const ask = async (request: () => Promise<any>) => {
  try {
    return (await request())?.toJSON();
  } catch (err: any) {
    if (err?.name === 'NotAllowedError' || err?.name === 'AbortError') {
      return undefined;
    }
    throw err;
  }
};

export const createPasskey = (options: any) =>
  ask(() =>
    navigator.credentials.create({
      publicKey: (
        window.PublicKeyCredential as any
      ).parseCreationOptionsFromJSON(options),
    })
  );

export const getPasskey = (options: any) =>
  ask(() =>
    navigator.credentials.get({
      publicKey: (
        window.PublicKeyCredential as any
      ).parseRequestOptionsFromJSON(options),
    })
  );
