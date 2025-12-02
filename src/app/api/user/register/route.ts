import dbConnect from '@/lib/dbConnect'
import Voter from '@/models/Voter'

interface RegisterRequestBody {
  name: string
  walletAddress: string
  studentId?: string
}

export async function POST(req: Request) {
  await dbConnect()

  const body: Partial<RegisterRequestBody> = await req.json()
  const { name, walletAddress, studentId } = body

  if (!name || !walletAddress) {
    return new Response(
      JSON.stringify({ success: false, message: 'name, walletAddress 필수' }),
      {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  }

  try {
    const voter = await Voter.create({ name, walletAddress, studentId })
    return new Response(JSON.stringify({ success: true, data: voter }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (err: unknown) {
    // MongoDB 중복 키 에러 처리
    if (
      err instanceof Error &&
      // @ts-ignore
      (err as any).code === 11000
    ) {
      return new Response(
        JSON.stringify({ success: false, message: '이미 등록된 지갑입니다.' }),
        {
          status: 409,
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
        }
      )
    }

    const message = err instanceof Error ? err.message : '서버 오류'
    console.error('API Error /api/user/register:', message)

    return new Response(JSON.stringify({ success: false, message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    })
  }
}
