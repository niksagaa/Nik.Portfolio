import { createClient } from '@/utils/supabase/client';
import { Testimonial } from '@/types';

function getSupabase() {
    return createClient();
}

const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function getApprovedComments() {
    const supabase = getSupabase();
    const { data, error } = await supabase
        .from('testimonials')
        .select('*')
        .eq('is_approved', true)
        .order('date', { ascending: false });

    if (error) {
        throw new Error('Error fetching approved testimonials: ' + error.message);
    }

    return data || [];
}

export async function getAllCommentsForAdmin() {
    const supabase = getSupabase();
    const { data, error } = await supabase
        .from('testimonials')
        .select('*')
        .order('date', { ascending: false });

    if (error) {
        throw new Error('Error fetching testimonials: ' + error.message);
    }

    return data || [];
}

export async function approveComment(id: string) {
    return setApprovalStatus(id, true);
}

export async function addNewcomment(testimonial: Testimonial) {
    const supabase = getSupabase();
    const payload = {
        name: testimonial.name,
        role: testimonial.role,
        message: testimonial.message,
        rating: testimonial.rating,
        date: testimonial.date,
        is_approved: false,
    };

    const { data, error } = await supabase
        .from('testimonials')
        .insert([payload])
        .select('*');

    if (error) {
        throw new Error('Error sending testimonial: ' + error.message);
    }

    return data || [];
}

export async function deletecomment(id: string) {
    const cleanId = id?.toString().trim();
    if (!cleanId) {
        throw new Error('Testimonial ID is required.');
    }

    const supabase = getSupabase();
    const { data, error } = await supabase
        .from('testimonials')
        .delete()
        .eq('id', cleanId)
        .select('*');

    if (error) {
        throw new Error(error.message || 'Failed to delete testimonial.');
    }

    return data || [];
}


export async function setApprovalStatus(id: string, isApproved: boolean) {
    const cleanId = id?.toString().trim();
    if (!cleanId) {
        throw new Error('Testimonial ID is required.');
    }

    if (!UUID_REGEX.test(cleanId)) {
        throw new Error(`Invalid UUID format for testimonial ID: "${cleanId}"`);
    }

    const supabase = getSupabase();
    const { data, error } = await supabase
        .from('testimonials')
        .update({ is_approved: isApproved })
        .eq('id', cleanId)
        .select('*');

    if (error) {
        throw new Error('Error updating testimonial approval: ' + error.message);
    }

    if (!data || data.length === 0) {
        throw new Error('No matching testimonial row was updated in Supabase.');
    }

    return data;
}