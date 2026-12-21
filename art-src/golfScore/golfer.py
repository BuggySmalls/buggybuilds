def P(c, *pts):  # smooth path through points
    c.move_to(*pts[0])
    for a, b in zip(pts[1:-1], pts[2:]):
        mx, my = (a[0]+b[0])/2, (a[1]+b[1])/2; c.curve_to(a[0], a[1], a[0], a[1], mx, my)
    c.line_to(*pts[-1])
def limb(c, pts, w):
    c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND); c.set_line_width(w); P(c, *pts); c.stroke()
def golfer(c, dx=0, dy=0, col=CREAM):
    c.save(); c.translate(dx, dy); c.set_source_rgba(*col)
    # club shaft behind the back, clubhead low on the left
    c.set_line_width(2.2); c.set_line_cap(cairo.LINE_CAP_ROUND); c.move_to(46, 21); c.line_to(18, 52); c.stroke()
    c.move_to(14, 50); c.curve_to(13, 55, 19, 58, 23, 55); c.line_to(20, 50); c.close_path(); c.fill()
    # trail leg: knee kicked in toward the target, up on the toe
    # lead leg: posted up, straight
    limb(c, [(59, 66), (64, 94), (63, 120)], 10)
    tl = [(52, 66), (67, 91), (50, 114)]
    if col == CREAM: c.set_source_rgba(.03, .2, .1, 1); limb(c, tl[1:], 12); c.set_source_rgba(*col)
    limb(c, tl, 9.5); limb(c, [(50, 114), (46, 121)], 6)
    c.move_to(41, 118); c.line_to(48, 116); c.line_to(54, 126); c.line_to(45, 126); c.close_path(); c.fill()
    c.move_to(58, 119); c.curve_to(58, 128, 60, 127, 76, 127); c.curve_to(77, 122, 72, 119, 66, 118); c.close_path(); c.fill()
    # torso, chest open to the target, slight reverse C
    c.move_to(49, 32); c.curve_to(56, 28, 64, 29, 68, 33); c.curve_to(68, 46, 65, 57, 62, 68); c.line_to(48, 68); c.curve_to(47, 56, 47, 44, 49, 32); c.close_path(); c.fill()
    # arms wrapped up high, hands by the left ear
    limb(c, [(64, 34), (56, 25), (45, 20)], 6.5); limb(c, [(52, 34), (43, 31), (44, 21)], 6.5)
    c.arc(45, 20, 4, 0, 2*math.pi); c.fill()
    # head turned to watch it go, flat cap with brim forward
    c.arc(61, 18, 7.2, 0, 2*math.pi); c.fill(); limb(c, [(58, 25), (60, 30)], 5)
    c.move_to(53, 15); c.curve_to(55, 7, 67, 7, 69, 14); c.line_to(75, 15); c.curve_to(74, 17, 70, 17, 68, 16); c.line_to(54, 16); c.close_path(); c.fill()
    c.restore()
