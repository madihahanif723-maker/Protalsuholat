export function getStaffTaskFilter(user) {
  return user.role === 'staff' ? { assignedTo: user._id } : {};
}

export function canStaffUpdateTaskStatus(currentStatus, nextStatus) {
  const transitions = {
    assigned: ['in_progress'],
    in_progress: ['submitted'],
    needs_revision: ['in_progress'],
  };
  return transitions[currentStatus]?.includes(nextStatus) || false;
}
