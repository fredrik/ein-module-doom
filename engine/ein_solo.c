//
// Copyright(C) 2026 The ein-module-doom authors
//
// This program is free software; you can redistribute it and/or
// modify it under the terms of the GNU General Public License
// as published by the Free Software Foundation; either version 2
// of the License, or (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// DESCRIPTION:
//	Joining a game EiN hosts, in place of ein_net.c, for a game played
//	alone only: Strife, which multiplayer.patch leaves as it was. No
//	frame is a step of joining, and there is nothing to join.
//

#include "doomtype.h"

boolean EIN_NetFrame(void)
{
    return false;
}

void EIN_NetJoin(const char *address)
{
}
