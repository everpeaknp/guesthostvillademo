import { blockedSetFor, rangeBlocked } from './booking.js'

export function guestAllocation(guests, sharing = false) {
  if (!Number.isInteger(guests) || guests < 2) return null
  if (guests > 13) return { rooms: null, extraAdults: 0, hallSharing: true, hostRequired: true }
  return {
    rooms: sharing ? Math.floor(guests / 2) : Math.ceil(guests / 2),
    extraAdults: sharing ? guests % 2 : 0,
    hallSharing: false,
    hostRequired: guests > 6,
  }
}

export function roomsAvailable(stays, checkIn, checkOut, blockedNights, allRooms) {
  if (!checkIn || !checkOut || checkOut <= checkIn) return null
  return stays.every((room) => !rangeBlocked(blockedSetFor(room, blockedNights, allRooms), checkIn, checkOut))
}
