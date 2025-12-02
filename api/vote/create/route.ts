// src/app/api/vote/create/route.ts
import dbConnect from '@/lib/dbConnect'
import Vote from '@/models/Vote'
import Voter from '@/models/Voter'
import VoteLog from '@/models/VoteLog' // 🔥 추가 (중복 시도 로그)

export async function POST(req: Request) {
  try {
    await dbConnect()

    const body = await req.json()

    const walletAddress = body?.walletAddress as string | undefined
    const nullifierHash = body?.nullifierHash as string | undefined
    const candidate = body?.candidate as string | undefined

    if (!walletAddress || !candidate || !nullifierHash) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'walletAddress, nullifierHash, candidate 필수',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // 1) 유권자 조회
    const voterDoc = await Voter.findOne({ walletAddress }).lean()
    if (!voterDoc?._id) {
      return new Response(
        JSON.stringify({
          success: false,
          message: '등록되지 않은 유권자입니다.',
        }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // 2) 중복 투표 방지: nullifierHash 중복 확인
    const already = await Vote.exists({ nullifierHash })
    if (already) {
      // 🔥 중복 시도 로그 저장
      await VoteLog.create({
        walletAddress,
        nullifierHash,
        candidate,
        ip: req.headers.get('x-forwarded-for') ?? 'unknown',
      })

      return new Response(
        JSON.stringify({
          success: false,
          message: '이미 투표하였습니다. (중복 nullifierHash)',
        }),
        { status: 409, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // 3) 투표 생성
    const newVote = await Vote.create({
      voter: voterDoc._id,
      walletAddress,
      nullifierHash,
      candidate,
      timestamp: new Date(),
    })

    return new Response(
      JSON.stringify({
        success: true,
        message: '투표 기록 완료',
        data: {
          _id: newVote._id,
          walletAddress,
          nullifierHash,
          candidate,
          timestamp: newVote.timestamp,
        },
      }),
      { status: 201, headers: { 'Content-Type': 'application/json' } }
    )
  } catch (error: any) {
    console.error('API Error /api/vote/create:', error)

    if (error?.code === 11000) {
      // 🔥 Unique index 충돌(nullifierHash)
      return new Response(
        JSON.stringify({
          success: false,
          message: '이미 투표하였습니다. (unique index)',
        }),
        { status: 409, headers: { 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify({ success: false, message: 'Internal Server Error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
}
