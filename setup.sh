# Run by EiN at each setup of the module, as it is installed, updated and at every start, after the
# games module's. Once, on an installation that kept the WADs in one folder, /groups/users/doom, it
# makes each WAD the module plays a game of its own in /archive/games, named as its file without
# .wad (doom.wad is doom): games-adopt moves it in with its cover and touch layout, leads players'
# favourites to it and renames their saves from its old id, the file's name. Strife's voices,
# voices.wad, which are no game, go into Strife's, strife1, once it is one. The folder goes once
# nothing else is in it.
old=/groups/users/doom
if [ -d "$old" ]; then
  adopted=()
  for wad in "$old"/*.wad; do
    file=${wad##*/}
    case "$file" in voices.wad | '*.wad') continue ;; esac
    games-adopt doom "$wad" "${file%.wad}" --id "$file" && adopted+=("/archive/games/${file%.wad}")
  done
  if [ -f "$old/voices.wad" ] && [ -d /archive/games/strife1 ]; then
    mv "$old/voices.wad" /archive/games/strife1/
  fi
  # Each is described again once all are games: a PWAD adopted before its IWAD names it now.
  [ ${#adopted[@]} -gt 0 ] && games-describe "${adopted[@]}" > /dev/null
  # A marker beside the WADs that Freedoom 0.13.0 is there, which nothing reads.
  rm -f "$old/.freedoom-0.13.0"
  rmdir "$old" 2> /dev/null || true
fi
