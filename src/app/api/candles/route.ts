import { auth } from "@/auth";
import { pool } from "@/lib/db";

export async function GET() {
  const { rows } = await pool.query("select stone_id, count from candles");
  return Response.json(rows);
}

// One candle per person per stone. Needs a signed-in user.
export async function POST(req: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return Response.json({ error: "sign in first" }, { status: 401 });

  const { stoneId } = await req.json();
  if (typeof stoneId !== "string" || !stoneId) {
    return Response.json({ error: "bad stoneId" }, { status: 400 });
  }

  const added = await pool.query(
    `insert into candle_lits (user_id, stone_id) values ($1, $2)
     on conflict do nothing returning 1`,
    [userId, stoneId],
  );
  if (added.rowCount === 0) {
    return Response.json({ error: "already lit" }, { status: 409 });
  }
  const { rows } = await pool.query(
    `insert into candles (stone_id, count) values ($1, 1)
     on conflict (stone_id) do update set count = candles.count + 1
     returning count`,
    [stoneId],
  );
  return Response.json(rows[0]);
}
