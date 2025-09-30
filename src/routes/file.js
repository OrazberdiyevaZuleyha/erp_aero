const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const { File } = require('../models');
const auth = require('../middleware/auth');

const router = express.Router();

const uploadDir = path.join(__dirname, '..', '..', process.env.UPLOAD_DIR || 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760') }
});

router.post('/upload', auth, upload.single('file'), async (req, res) => {
  const file = req.file;
  if (!file) return res.status(400).json({ error: 'No file uploaded' });

  try {
    const record = await File.create({
      name: file.originalname,
      extension: path.extname(file.originalname).slice(1),
      mimeType: file.mimetype,
      size: file.size,
      ownerId: req.user.id,
      created_at: new Date()
    });
    const newFilename = record.id + '.' + record.extension;
    const newPath = path.join(uploadDir, newFilename);
    fs.renameSync(file.path, newPath);

    res.status(201).json(record);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});


router.get('/list', auth, async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const list_size = parseInt(req.query.list_size) || 10;
  const offset = (page - 1) * list_size;

  try {
    const { count, rows } = await File.findAndCountAll({
      where: { ownerId: req.user.id },
      limit: list_size,
      offset,
      order: [['created_at', 'DESC']]
    });

    res.json({
      page,
      list_size,
      total: count,
      total_pages: Math.ceil(count / list_size),
      items: rows
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/:id', auth, async (req, res) => {
  try {
    const file = await File.findOne({ 
      where: { id: req.params.id, ownerId: req.user.id } 
    });
    if (!file) return res.status(404).json({ error: 'Not found' });
    res.json(file);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/download/:id', auth, async (req, res) => {
  try {
    const file = await File.findOne({ 
      where: { id: req.params.id, ownerId: req.user.id } 
    });
    if (!file) return res.status(404).json({ error: 'Not found' });

    const fullPath = path.join(uploadDir, file.id + '.' + file.extension);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: 'File missing on server' });
    }

    res.download(fullPath, file.name);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.delete('/delete/:id', auth, async (req, res) => {
  try {
    const file = await File.findOne({ 
      where: { id: req.params.id, ownerId: req.user.id } 
    });
    if (!file) return res.status(404).json({ error: 'Not found' });

    const fullPath = path.join(uploadDir, file.id + '.' + file.extension);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }

    await file.destroy();
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.put('/update/:id', auth, upload.single('file'), async (req, res) => {
  const newFile = req.file;
  if (!newFile) return res.status(400).json({ error: 'No file uploaded' });

  try {
    const file = await File.findOne({ 
      where: { id: req.params.id, ownerId: req.user.id } 
    });
    if (!file) return res.status(404).json({ error: 'Not found' });

    const oldPath = path.join(uploadDir, file.id + '.' + file.extension);
    if (fs.existsSync(oldPath)) {
      fs.unlinkSync(oldPath);
    }

    file.name = newFile.originalname;
    file.extension = path.extname(newFile.originalname).slice(1);
    file.mimeType = newFile.mimetype;
    file.size = newFile.size;
    file.created_at = new Date();
    await file.save();
    const newFilename = file.id + '.' + file.extension;
    const newPath = path.join(uploadDir, newFilename);
    fs.renameSync(newFile.path, newPath);

    res.json(file);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
