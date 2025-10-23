import type { NextApiRequest, NextApiResponse } from 'next';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const { userId, planId } = req.body;
  // Trả về transaction giả lập
  res.status(200).json({ transactionId: 'txn_123456', status: 'pending' });
}
    