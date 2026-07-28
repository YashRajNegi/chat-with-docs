import multer from 'multer'
import path from 'path'
import fs from 'fs'

// ensure uploads directory exists
if (!fs.existsSync('uploads')) {
    fs.mkdirSync('uploads', { recursive: true });
}

//storage config


const storage = multer.diskStorage({
    destination: (req,res,cb) => {
        cb(null, 'uploads/');
    },

    filename: (req,file,cb) => {
        cb(null, file.originalname);
    }
});

// filter (only PDF files)

const fileFilter = (req,file,cb) => {
    if (file.mimetype === 'application/pdf') {
        cb(null, true);
    } else {
        cb(new Error('Only PDF files are allowed!'),false);
    }
};

const upload = multer({
    storage,
    fileFilter,
})

export default upload;
