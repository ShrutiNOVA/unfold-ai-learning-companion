export const array = [3, 8, 12, 17, 23, 31, 38, 42, 56] as const
export const target = 31

export const objective = 'Explain how Binary Search works on a sorted array, trace the changes to its search boundaries, and identify the position of a target element.'
export const introduction = 'Binary Search is an efficient searching algorithm used to find an element in a sorted collection. Instead of checking every element one by one, it repeatedly divides the search range into two halves.'
export const steps = [
  'Initialise low to the first index and high to the last index.',
  'Calculate the middle index: mid = floor((low + high) / 2).',
  'Compare the middle element with the target. If equal, the element has been found. If it is smaller than the target, search the right half by updating low = mid + 1. If it is greater than the target, search the left half by updating high = mid - 1.',
  'Repeat while low <= high.',
  'If low > high, the target is not present.',
]
export const important = [
  'The input must be sorted in ascending order.',
  'Array indexing starts from zero.',
  'Each iteration eliminates approximately half of the remaining search range.',
  'Time complexity: O(log n).',
  'Auxiliary space for the iterative approach: O(1).',
  'This card assumes that all array elements are distinct.',
]
export const task = [
  'The initial values of low and high.',
  'The mid index and corresponding array element in every iteration.',
  'How low or high changes after each comparison.',
  'The final index at which the target is found.',
  'The number of middle elements inspected.',
]
