/**
 * Download files from an SFTP server.
 * Python equivalent: python/19_download_from_sftp.py
 *
 * Requires: npm install ssh2-sftp-client
 * ssh2-sftp-client is the standard SFTP library in Node.js.
 */

require('./load-env');

const SftpClient = require('ssh2-sftp-client');

async function getSftpClient(host, port, username, password) {
  const sftp = new SftpClient();
  await sftp.connect({ host, port, username, password });
  return sftp;
}

/**
 * Download a remote file and return its contents as a Buffer.
 */
async function downloadFileAsBuffer(sftp, remotePath) {
  return sftp.get(remotePath);
}

/**
 * List all file names in a remote directory.
 */
async function listRemoteFiles(sftp, remoteDir) {
  const entries = await sftp.list(remoteDir);
  return entries.filter(e => e.type === '-').map(e => e.name);
}

async function main() {
  // Replace with real credentials (load from Secrets Manager in Lambda).
  const HOST       = 'sftp.aeris.example.com';
  const PORT       = 22;
  const USERNAME   = 'aeris_user';
  const PASSWORD   = 'secret';
  const REMOTE_DIR = '/invoices/2026-04/';

  const sftp = await getSftpClient(HOST, PORT, USERNAME, PASSWORD);

  const files = await listRemoteFiles(sftp, REMOTE_DIR);
  console.log('Remote files:', files);

  for (const fileName of files) {
    const buffer = await downloadFileAsBuffer(sftp, `${REMOTE_DIR}${fileName}`);
    console.log(`Downloaded ${fileName}: ${buffer.length} bytes`);
  }

  await sftp.end();
}

main().catch(console.error);
