// Sunseed Grove. Mode 3 meadow and 1D, 256-color hardware sprites.
// fixture.py appends the painting, OBJ palette and tiles in that order.
.syntax unified
.arm
.text
b .Lstart
.org 0xA0
.ascii "SUNSEED     GRVE00"
.byte 0x96
.org 0xC0

// Transfer words from the ROM cursor r1. DMA3 stalls the CPU until done.
.macro upload dest, words
 ldr r2, =\dest
 ldr r3, =(0x84000000 + \words)
 str r1, [r0, #0xd4]
 str r2, [r0, #0xd8]
 str r3, [r0, #0xdc]
 add r1, r1, #(4 * \words)
.endm

// Keep calls local and relocation-free in the unlinked .text image.
.macro wait_frame
 mov lr, pc
 b .Lwait
.endm

.Lstart:
 mov r0, #0x04000000
 // Leave the layers off while loading, with a dark green backdrop.
 mov r1, #0x05000000
 ldr r2, =0x24e3
 strh r2, [r1]
 mov r2, #3
 strh r2, [r0]
 ldr r1, =0x08000800
 upload 0x06000000, 19200
 upload 0x05000200, 128
 upload 0x06014000, 4096
 mov r1, #0x07000000
 mov r2, #0x200
 mov r3, #1024
.Lhide:
 subs r3, r3, #8
 strh r2, [r1, r3]
 bne .Lhide
 // Semi-transparent shadows over BG2.
 mov r2, #0x400
 strh r2, [r0, #0x50]
 ldr r2, =0x0a06
 strh r2, [r0, #0x52]
 add r12, r0, #0x130
 mov r4, #0                       // bee x, y relative to (120, 80)
 mov r5, #0
 mov r6, #0                       // filled cells, low two bits select flower
 mov r9, #0                       // animation clock
 mov r10, #0                      // pollinated, packed BCD
 mov r11, #0                      // pollen burst countdown
 wait_frame
 // Show BG2 one frame before the sprites, preserving input timing.
 ldr r2, =0x403
 strh r2, [r0]
 wait_frame
 ldr r2, =0x1443
 strh r2, [r0]
 b .Lupdate

.Lwait:
 ldrh r2, [r0, #6]
 cmp r2, #160
 bhs .Lwait
.Lblank:
 ldrh r2, [r0, #6]
 cmp r2, #160
 blo .Lblank
 bx lr

.Lstep:
 wait_frame
 add r9, r9, #1
 cmp r11, #0
 subne r11, r11, #1
 ldrh r2, [r12]
 tst r2, #16
 addeq r4,r4,#1
 tst r2, #32
 subeq r4,r4,#1
 tst r2, #64
 subeq r5,r5,#1
 tst r2, #128
 addeq r5,r5,#1
 cmp r4, #44
 movgt r4, #44
 cmn r4, #44
 mvnlt r4, #43
 cmp r5, #36
 movgt r5, #36
 cmn r5, #36
 mvnlt r5, #35
 sub r2,r4,r7
 add r2,r2,#8
 cmp r2,#16
 bhi .Lupdate
 sub r2,r5,r8
 add r2,r2,#8
 cmp r2,#16
 bhi .Lupdate
 and r6, r6, #3
 add r6, r6, #1
 mov r11, #23
 // Decimal carry at each nibble, wrapping 999 to 000.
 add r10, r10, #1
 and r2, r10, #15
 cmp r2, #10
 addeq r10, r10, #6
 and r2, r10, #0xf0
 cmp r2, #0xa0
 addeq r10, r10, #0x60
 cmp r10, #0xa00
 moveq r10, #0

// attr0 and attr1 for a square at (x+dx, y+dy). 32x16 shadows
// use the same size bits as 32x32 sprites but set wide and alpha.
.macro place slot, x, y, dx, dy, size=0x8000, mode=0
 add r2, \y, #\dy
 orr r2, r2, #(0x2000 + \mode)
 add r3, \x, #\dx
 orr r3, r3, #\size
 orr r2, r2, r3, lsl #16
 str r2, [r1, #(8 * \slot)]
.endm

.macro tile slot, index
 ldr r2, =\index
 strh r2, [r1, #(8 * \slot + 4)]
.endm

.Lupdate:
 tst r6, #2
 moveq r7, #34
 mvnne r7, #33
 tst r6, #1
 moveq r8, #26
 mvnne r8, #25

 // OAM order keeps both five-pixel centers visible even on overlap.
 place 0, r4, r5, 117, 77, 0
 tile 0, 512
 place 1, r7, r8, 117, 77, 0
 tile 1, 514
 place 2, r4, r5, 104, 64
 // Four frames per wing pose, cycling through 0, 1, 2, 1.
 and r2, r9, #12
 cmp r2, #12
 moveq r2, #4
 mov r3, #532
 add r2, r3, r2, lsl #3
 strh r2, [r1, #20]
 place 3, r7, r8, 104, 64
 tile 3, 628
 place 4, r4, r5, 104, 85, 0x8000, 0x4400
 tile 4, 516
 place 5, r7, r8, 104, 85, 0x8000, 0x4400
 tile 5, 516

 // Tiny scoreboard. One honey cell per stop on the circuit.
 .macro digit slot, x, shift
 place \slot, lr, lr, \x, 10, 0
 mov r2, r10, lsr #\shift
 and r2, r2, #15
 mov r3, #660
 add r2, r3, r2, lsl #1
 strh r2, [r1, #(8 * \slot + 4)]
 .endm

 mov lr, #0
 digit 6, 25, 8
 digit 7, 32, 4
 digit 8, 39, 0

 .macro cell slot, x, n
 place \slot, lr, lr, \x, 10, 0
 mov r2, #680
 cmp r6, #\n
 addhs r2, r2, #2
 strh r2, [r1, #(8 * \slot + 4)]
 .endm

 cell 9, 51, 1
 cell 10, 60, 2
 cell 11, 69, 3
 cell 12, 78, 4

 // Three expanding pollen rings, then hide until the next visit.
 place 13, r4, r5, 104, 64
 mov r3, r11, lsr #3
 mov r2, #748
 sub r2, r2, r3, lsl #5
 strh r2, [r1, #108]
 cmp r11, #0
 moveq r2, #0x200
 strheq r2, [r1, #104]

 // Glints blink on opposite sides of the next blossom.
 place 14, r7, r8, 104, 68, 0
 place 15, r7, r8, 130, 81, 0
 and r2, r9, #48
 mov r3, #780
 add r2, r3, r2, lsr #3
 strh r2, [r1, #116]
 cmp r2, #784
 subhs r2, r2, #4
 addlo r2, r2, #4
 strh r2, [r1, #124]

 // Wind-blown petals. Keep them behind the player and clear of the HUD.
 .macro drift slot, x, phase
 add lr, r9, #\phase
 mov r2, lr, lsr #3
 and r2, r2, #31
 tst r2, #16
 eorne r2, r2, #31
 add r2, r2, #\x
 and r3, lr, #255
 .if \x < 90
 cmp r3, #26
 movlo r3, #160
 cmp r3, #248
 movhs r3, #160
 .endif
 orr r3, r3, #0x2000
 orr r2, r3, r2, lsl #16
 str r2, [r1, #(8 * \slot)]
 and r2, lr, #24
 mov r3, #788
 add r2, r3, r2, lsr #2
 strh r2, [r1, #(8 * \slot + 4)]
 .endm
 drift 16, 43, 50
 drift 17, 164, 125
 drift 18, 105, 214
 b .Lstep
.ltorg
.org 2048
