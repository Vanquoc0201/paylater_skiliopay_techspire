import type { NextApiRequest, NextApiResponse } from 'next';
export default function handle(req : NextApiRequest, res: NextApiResponse){
    const {userId} = req.body;
    // Giả lập kiểm tra eligibility
    if (userId === 'eligibleUser') {
        res.status(200).json({ eligible: true });
    } else {
        res.status(200).json({ eligible: false, reason: 'User not eligible' });
    }
}