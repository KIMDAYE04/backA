import dbConnect from '../../../../../lib/dbConnect'
import Vote from '../../../../../models/Vote'

export async function GET(req: Request) {
  try {
    await dbConnect() // MongoDB 연결

    // 1) 모든 투표 조회
    const allVotes = await Vote.find({}).lean()

    // 2) 후보별 투표 수 집계
    const results = allVotes.reduce<Record<string, number>>((acc, vote) => {
      const candidate = vote.candidate
      if (!candidate) return acc
      acc[candidate] = (acc[candidate] || 0) + 1
      return acc
    }, {})

    // 3) nullifierHash 중복 카운트 (디버그용)
    const duplicateCheck =
      allVotes.length !== new Set(allVotes.map((v) => v.nullifierHash)).size

    // 4) 최종 응답
    const finalResponse = {
      success: true,
      totalVotes: allVotes.length,
      results,
      hasDuplicates: duplicateCheck,
      message: '투표 결과 조회 성공',
    }

    // 5) 성공 응답
    return new Response(JSON.stringify(finalResponse), {
      status: 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('API Error /api/vote/results:', message)

    return new Response(
      JSON.stringify({
        success: false,
        message: '서버 오류: DB 조회 실패',
        error: message,
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }
    )
  }
}
