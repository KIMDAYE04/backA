import dbConnect from '@/lib/dbConnect'
import Vote from '@/models/Vote'
import Voter from '@/models/Voter'
import Poll from '@/models/Poll'

const MAX_CANDIDATES = 8

interface VoteRequestBody {
  walletAddress: string
  nullifierHash: string
  candidate: string
  pollId: string
  txHash?: string
}

export async function POST(req: Request) {
  try {
    await dbConnect()

    const body: Partial<VoteRequestBody> = await req.json()
    const walletAddress = body.walletAddress
    const nullifierHash = body.nullifierHash
    const candidate = body.candidate
    const pollId = body.pollId
    const txHash = body.txHash

    // 1️⃣ 필수 입력 검증
    if (!walletAddress || !nullifierHash || !candidate || !pollId) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'walletAddress, nullifierHash, candidate, pollId 필수',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // 2️⃣ candidate 범위 검증 (0~MAX_CANDIDATES-1)
    const candidateNum = Number(candidate)
    if (
      isNaN(candidateNum) ||
      candidateNum < 0 ||
      candidateNum >= MAX_CANDIDATES
    ) {
      return new Response(
        JSON.stringify({
          success: false,
          message: `candidate 값이 0~${MAX_CANDIDATES - 1} 범위를 벗어남`,
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // 3️⃣ 유권자 조회
    const voterDoc = await Voter.findOne({ walletAddress }).lean()
    if (!voterDoc) {
      return new Response(
        JSON.stringify({
          success: false,
          message: '등록되지 않은 유권자입니다.',
        }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // 4️⃣ Poll 확인
    const pollDoc = await Poll.findOne({ pollId }).lean()
    if (!pollDoc) {
      return new Response(
        JSON.stringify({
          success: false,
          message: '존재하지 않는 투표입니다.',
        }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // 5️⃣ 동일 nullifierHash 중복 투표 방지
    const already = await Vote.exists({ pollId, nullifierHash })
    if (already) {
      return new Response(
        JSON.stringify({
          success: false,
          message: '이미 해당 신원으로 투표가 존재합니다.',
        }),
        { status: 409, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // 6️⃣ 투표 기록 생성
    const newVote = await Vote.create({
      voter: voterDoc._id,
      walletAddress: voterDoc.walletAddress,
      pollId,
      candidate,
      nullifierHash,
      txHash,
      timestamp: new Date(),
    })

    return new Response(
      JSON.stringify({
        success: true,
        message: '투표 기록 완료',
        data: {
          _id: newVote._id,
          walletAddress: voterDoc.walletAddress,
          nullifierHash: newVote.nullifierHash,
          candidate: newVote.candidate,
          pollId: newVote.pollId,
          timestamp: newVote.timestamp,
        },
      }),
      { status: 201, headers: { 'Content-Type': 'application/json' } }
    )
  } catch (error: unknown) {
    // MongoDB 중복 키 에러 처리
    if (
      error instanceof Error &&
      // @ts-ignore
      (error as any).code === 11000
    ) {
      return new Response(
        JSON.stringify({
          success: false,
          message: '중복된 nullifierHash — 이미 투표가 기록됨.',
        }),
        { status: 409, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const message =
      error instanceof Error ? error.message : 'Internal Server Error'
    console.error('API Error /api/vote/create:', message)

    return new Response(JSON.stringify({ success: false, message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    })
  }
}
