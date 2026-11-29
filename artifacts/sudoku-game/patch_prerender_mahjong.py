import io

p = "scripts/prerender-public.mjs"
s = io.open(p, encoding="utf-8").read()
orig = s

def rep(old, new, count=1):
    global s
    assert s.count(old) >= 1, "NOT FOUND: " + old[:80]
    s = s.replace(old, new, count)

# 1. link lists — add mahjong entries after each memory-order entry
rep('      ["/memory-order", "Play Memory Order online"],',
    '      ["/memory-order", "Play Memory Order online"],\n      ["/mahjong", "Play Mahjong Solitaire online"],')
rep('      ["/memory-order", "Play Memory Order"],\n      ["/memory-order-challenge", "Try the Memory Order daily challenge"],',
    '      ["/memory-order", "Play Memory Order"],\n      ["/memory-order-challenge", "Try the Memory Order daily challenge"],\n      ["/mahjong", "Play Mahjong Solitaire"],\n      ["/mahjong-challenge", "Try the Mahjong daily challenge"],')
rep('      ["/leaderboard/memory-order/", "View all-time Memory Order scores"],',
    '      ["/leaderboard/memory-order/", "View all-time Memory Order scores"],\n      ["/leaderboard/mahjong/", "View all-time Mahjong Solitaire scores"],')
rep('      ["/memory-order", "Play Memory Order"],\n      ["/quiz/science", "Play the quizzes"],\n      ["/guides", "Read the puzzle guides"],',
    '      ["/memory-order", "Play Memory Order"],\n      ["/mahjong", "Play Mahjong Solitaire"],\n      ["/quiz/science", "Play the quizzes"],\n      ["/guides", "Read the puzzle guides"],')

# 2. route blocks — /mahjong + /mahjong-challenge before /quiz/science
rep('''  {
    route: "/quiz/science",''',
    '''  {
    route: "/mahjong",
    title: "Mahjong Solitaire Online Free | Match the Tiles",
    description:
      "Play free Mahjong Solitaire online. Clear stacked tile layouts by matching identical free pairs across Easy, Medium, Hard, and Expert levels — with daily challenges, duels, and leaderboards.",
    heading: "Mahjong Solitaire Online Free",
    intro:
      "A pyramid of face tiles is stacked in layers. A tile can be picked only when nothing sits on top of it and neither side neighbour is still in play — match two identical free tiles to remove them and clear the board.",
    sections: [
      ["Four layouts that scale", "Easy deals a 48-tile two-layer board (Kids), Medium and Hard add a third layer, and Expert stacks five layers of 180 tiles (Adult). Hints are limited per level."],
      ["How scoring works", "Points start from a level base and adjust for completion and speed — faster clears earn more, while hints and undos reduce efficiency. XP and gems scale with the level."],
      ["Daily and friend challenges", "The daily Mahjong challenge deals the same seeded layout to every player each day. You can also challenge a friend head-to-head on the same board."],
      ["Play as a guest or save progress", "Start a round without an account. Optional Google sign-in connects your results, stats, and streaks to a profile across devices."],
    ],
    links: [
      ["/leaderboard/mahjong/", "View the Mahjong leaderboard"],
      ["/mahjong-challenge", "Play today's Mahjong challenge"],
      ["/guides", "Read the Mahjong guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/mahjong-challenge",
    title: "Daily Mahjong Solitaire Challenge | Play Brain Games . Online",
    description:
      "Play today's shared Mahjong Solitaire layout — the same seeded tile arrangement for every player — and compare your score on the daily leaderboard.",
    heading: "Daily Mahjong Solitaire Challenge",
    intro:
      "Everyone clears the same seeded tile layout each day, refreshed at 00:00 UTC. Clear it faster and cleaner to post your score.",
    sections: [
      ["One shared layout each day", "The daily Mahjong challenge uses the same level and seed for every player on that date."],
      ["Score by speed and efficiency", "Points reward fast clears, and using fewer hints and undos keeps your efficiency bonus high."],
      ["Compare with other players", "The daily leaderboard shows completion times and points, and you can return tomorrow to build a streak."],
    ],
    links: [
      ["/mahjong", "Play Mahjong Solitaire"],
      ["/leaderboard/mahjong/", "View the Mahjong leaderboard"],
      ["/guides", "Read the Mahjong guide"],
      ["/challenges", "Challenge another player"],
    ],
    schemaType: "WebApplication",
  },
  {
    route: "/quiz/science",''')

# 3. leaderboard route block before /rubiks
rep('''  {
    route: "/rubiks",''',
    '''  {
    route: "/leaderboard/mahjong",
    title: "Mahjong Solitaire Leaderboard | Play Brain Games . Online",
    description:
      "Compare all-time Mahjong Solitaire scores across Easy, Medium, Hard, and Expert layouts.",
    heading: "Mahjong Solitaire Leaderboard",
    intro:
      "See the players with the highest combined points across completed Mahjong Solitaire games of every level.",
    sections: [
      ["Scores across every layout", "Points from completed Easy, Medium, Hard, and Expert boards count toward this all-time board."],
      ["Compare all games", "The all-games leaderboard also includes every other game's scores from weekly, monthly, and all-time results."],
    ],
    links: [
      ["/leaderboard/", "View the all-games leaderboard"],
      ["/mahjong", "Play Mahjong Solitaire"],
      ["/mahjong-challenge", "Try today's challenge"],
    ],
    schemaType: "CollectionPage",
  },
  {
    route: "/rubiks",''')

# 4. copy updates
s = s.replace("fourteen free games", "fifteen free games")
s = s.replace("Fourteen games, one place:", "Fifteen games, one place:")
s = s.replace("all fourteen games combined", "all fifteen games combined")
s = s.replace("All fourteen can be started", "All fifteen can be started")
s = s.replace("brings together fourteen games", "brings together fifteen games")
s = s.replace("Fourteen games, many kinds of play", "Fifteen games, many kinds of play")
s = s.replace("Memory Order tests visual sequence memory; and the Science", "Memory Order tests visual sequence memory; Mahjong Solitaire tests planning tile-matching pairs under stacking pressure; and the Science")
s = s.replace("Leaderboards cover all fourteen games", "Leaderboards cover all fifteen games")
s = s.replace("| Fourteen Free Games", "| Fifteen Free Games")
s = s.replace("Snake, Odd Images, Memory Order, and Science, Maths & GK quizzes", "Snake, Odd Images, Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes")
s = s.replace("Memory Order, and Science, Maths & GK quizzes", "Memory Order, Mahjong Solitaire, and Science, Maths & GK quizzes")

io.open(p, "w", encoding="utf-8").write(s)
print("done, delta:", len(s) - len(orig))
