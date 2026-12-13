const mongoose = require('mongoose');
const { Readable } = require('stream');

let bucket;
function getBucket() {
  if (!bucket) {
    bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'uploads' });
  }
  return bucket;
}

function uploadBuffer(file, adminId) {
  return new Promise((resolve, reject) => {
    const stream = getBucket().openUploadStream(file.originalname || 'image.jpg', {
      metadata: { admin: String(adminId), contentType: file.mimetype || 'image/jpeg' },
    });
    Readable.from(file.buffer).pipe(stream).on('error', reject).on('finish', () => resolve(stream.id));
  });
}

async function findFile(id) {
  if (!id || !mongoose.isValidObjectId(id)) return null;
  const files = await getBucket().find({ _id: new mongoose.Types.ObjectId(String(id)) }).toArray();
  return files[0] || null;
}

function readBuffer(id) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    getBucket()
      .openDownloadStream(new mongoose.Types.ObjectId(String(id)))
      .on('data', (c) => chunks.push(c))
      .on('error', reject)
      .on('end', () => resolve(Buffer.concat(chunks)));
  });
}

async function deleteFile(id) {
  if (!id) return;
  try {
    await getBucket().delete(new mongoose.Types.ObjectId(String(id)));
  } catch {
    /* already deleted */
  }
}

module.exports = { getBucket, uploadBuffer, findFile, readBuffer, deleteFile };
