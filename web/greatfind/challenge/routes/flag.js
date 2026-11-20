const express = require('express');
const { requireFlagAccess} = require('../middleware/auth');
const router = express.Router();

router.get('/', requireFlagAccess, (req, res) => {
  res.json({
    flag: process.env.RCTF_FLAG || "Securinets{th3_sm4ll3st_clu3_h1d3s_th3_b1gg3st_s3cr3t}"
  });
});

module.exports = router;