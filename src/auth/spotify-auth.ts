import crypto from 'crypto';
import http from 'http';
import { shell } from 'electron';
import { Environment } from '../environment/environment';

const CLIENT_ID = Environment.SPOTIFY_CLIENT_ID;
const REDIRECT_URI = Environment.SPOTIFY_REDIRECT_URI;

const SCOPES = [
    'streaming',
    'user-read-email',
    'user-read-private',
    'user-read-playback-state',
    'user-modify-playback-state',
].join(' ');

//PKCE helpers
function generateCodeVerifier(): string {
    return crypto.randomBytes(32).toString('base64url');
}

async function generateCodeChallenge(verifier: string): Promise<string> {
    const hash = crypto.createHash('sha256').update(verifier).digest();
    return Buffer.from(hash).toString('base64url');
}


//Opens Spotify login in the user's browser and waits fro the callback
export async function authenticate(): Promise<string>{
    const verifier = generateCodeVerifier();
    const challenge = await generateCodeChallenge(verifier);

    const authUrl = new URL('https://accounts.spotify.com/authorize');
    authUrl.searchParams.set('client_id', CLIENT_ID);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('redirect_uri', REDIRECT_URI);
    authUrl.searchParams.set('scope', SCOPES);
    authUrl.searchParams.set('code_challenge_method', 'S256');
    authUrl.searchParams.set('code_challenge', challenge);

    //Open in default browser
    shell.openExternal(authUrl.toString());

    //Wait for the callback
    const code = await waitForCode();

    //Exchange code for access tolen
    const token = await exchangeCodeForToken(code, verifier);
    return token;
}

function waitForCode(): Promise<string> {
    return new Promise((resolve, reject) => {
        const server = http.createServer((req, res) => {
            const url = new URL(req.url!, 'http://127.0.0.1:8888');
            const code = url.searchParams.get('code');

            if(code) {
                res.writeHead(200, {'Content-Type': 'text/html'});
                res.end('<h2>Login successful! You can close this window.</h2>');
                server.close();
                resolve(code);
            }else {
                reject(new Error('No authorization code received.'));
            }
        })
        server.listen(8888, '127.0.0.1');
    })
}

async function exchangeCodeForToken(code: string, verifier: string): Promise<string> {
    const response = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: {'Content-Type': 'application/x-www-form-urlencoded'},
        body: new URLSearchParams({
            grant_type: 'authorization_code',
            code,
            redirect_uri: REDIRECT_URI,
            client_id: CLIENT_ID,
            code_verifier: verifier
        }),
    });

    const data = await response.json();
    return data.access_token;
}